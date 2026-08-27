# -*- coding: utf-8 -*-
"""
Genera las bandas fotograficas de Manta que usa la aplicacion.

    python scripts/preparar-bandas.py

Cada banda lleva **cocido** el recorte, el desenfoque, la saturacion y el velo
oscuro que hace legible el texto blanco. Lo que NO lleva cocido es el fundido
final hacia el fondo de la pagina: ese lo pinta `PhotoBand` en tiempo real con
un degradado, porque el color al que hay que fundir cambia entre el modo claro
(#FFFFFF) y el oscuro (#14161A). Cociendolo habria que duplicar cada archivo.

El velo no se elige a ojo. Para cada banda se busca la opacidad minima que deja
el texto blanco en 4.5:1 sobre su PEOR pixel, recorriendo la imagen entera y
linealizando el sRGB segun la WCAG 2.1.
"""
import os
from PIL import Image, ImageEnhance, ImageFilter

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIGEN = os.path.join(RAIZ, "assets", "images", "manta-fondo.jpg")
DESTINO = os.path.join(RAIZ, "assets", "images", "bandas")

# Se exporta al doble de los puntos de diseno para que no se vea blando en
# pantallas 2x y 3x.
ESCALA = 2
ANCHO_DISENO = 390

LINEAL = []
for _v in range(256):
    _c = _v / 255.0
    LINEAL.append(_c / 12.92 if _c <= 0.04045 else ((_c + 0.055) / 1.055) ** 2.4)


def luminancia(px):
    return 0.2126 * LINEAL[px[0]] + 0.7152 * LINEAL[px[1]] + 0.0722 * LINEAL[px[2]]


def maximo(im):
    hi = 0.0
    for px in im.convert("RGB").getdata():
        L = luminancia(px)
        if L > hi:
            hi = L
    return hi


def contraste_blanco(L):
    return 1.05 / (L + 0.05)


def recortar(im, ancho, alto, foco, zoom):
    """
    Recorte `cover` con encuadre horizontal elegible: 0 izquierda, 1 derecha.

    El `zoom` no es un capricho: la fotografia es apaisada (1024x571) y una
    franja de 390 de ancho se lleva todo el ancho disponible, asi que sin
    acercarse el `foco` no cambia nada y salen recortes identicos.
    """
    e = max(ancho / im.width, alto / im.height) * zoom
    n = im.resize((round(im.width * e), round(im.height * e)), Image.LANCZOS)
    x = round((n.width - ancho) * foco)
    y = round((n.height - alto) * 0.5)
    return n.crop((x, y, x + ancho, y + alto))


def velo(im, arriba, abajo, hasta):
    """Velo oscuro descendente: de `arriba` a `abajo`, y luego se disuelve."""
    mask = Image.new("L", im.size)
    p = mask.load()
    for y in range(im.height):
        f = y / im.height
        if f <= hasta:
            v = arriba + (abajo - arriba) * (f / hasta if hasta else 0)
        else:
            v = abajo * max(0.0, 1 - (f - hasta) / (1 - hasta)) ** 1.1
        for x in range(im.width):
            p[x, y] = int(255 * v)
    return Image.composite(Image.new("RGB", im.size, (10, 16, 26)), im, mask)


# nombre, alto en puntos, foco, zoom, hasta, zona de texto (en puntos), blur, sat
BARRA = (0, 6, 390, 50)
BANDAS = [
    ("inicio", 377, 0.50, 1.0, 0.66, (0, 52, 390, 228), 2.6, 0.92),
    ("acceso", 844, 0.50, 1.0, 1.00, (0, 280, 390, 440), 3.4, 0.82),
    ("explorar", 150, 0.10, 1.9, 0.86, BARRA, 2.6, 0.92),
    ("entradas", 150, 0.44, 1.9, 0.86, BARRA, 2.6, 0.92),
    ("perfil", 150, 0.78, 1.9, 0.86, BARRA, 2.6, 0.92),
    ("organizador", 150, 1.00, 1.9, 0.86, BARRA, 2.6, 0.92),
]


def main():
    os.makedirs(DESTINO, exist_ok=True)
    base = Image.open(ORIGEN).convert("RGB")

    print("origen: %dx%d" % base.size)
    print()
    print("%-14s %-12s %7s %11s %8s" % ("banda", "exportada", "velo", "blanco", "KB"))
    print("-" * 58)

    for nombre, alto_pt, foco, zoom, hasta, zona_pt, blur, sat in BANDAS:
        ancho = ANCHO_DISENO * ESCALA
        alto = alto_pt * ESCALA
        zona = tuple(v * ESCALA for v in zona_pt)

        im = ImageEnhance.Color(recortar(base, ancho, alto, foco, zoom)).enhance(sat)
        im = im.filter(ImageFilter.GaussianBlur(blur * ESCALA))

        f = 0.28
        while f < 0.98:
            if contraste_blanco(maximo(velo(im, min(1.0, f + 0.16), f, hasta).crop(zona))) >= 4.5:
                break
            f += 0.02

        final = velo(im, min(1.0, f + 0.16), f, hasta)
        ratio = contraste_blanco(maximo(final.crop(zona)))

        ruta = os.path.join(DESTINO, "manta-%s.jpg" % nombre)
        final.save(ruta, "JPEG", quality=86, optimize=True, progressive=True)
        kb = os.path.getsize(ruta) / 1024

        aviso = "" if ratio >= 4.5 else "  <-- NO CUMPLE"
        print("%-14s %-12s %6.0f%% %9.2f:1 %7.1f%s"
              % (nombre, "%dx%d" % (ancho, alto), f * 100, ratio, kb, aviso))

    print()
    print("Escritas en assets/images/bandas/")


if __name__ == "__main__":
    main()
