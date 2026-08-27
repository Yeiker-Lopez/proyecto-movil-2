# Prompt para generar propuestas de diseño

Texto listo para pegar en una IA generativa de diseño (Claude, ChatGPT, Midjourney con
adaptación, Figma AI, v0, Lovable…). Describe la lógica de negocio de la aplicación, que
es lo que condiciona la interfaz.

Si cambias algo del producto, actualiza este archivo: un prompt desactualizado produce
diseños que no encajan con lo que hay construido.

---

## El prompt

```text
Actúa como un director de arte y diseñador de producto senior, especializado en
marketplaces móviles y en interfaces de estética premium y minimalista.

Necesito que me propongas VARIAS direcciones visuales distintas para una aplicación
móvil que ya está construida y funcionando. No quiero una sola propuesta: quiero
opciones que compitan entre sí.

═══════════════════════════════════════════════════════════════
1. QUÉ ES LA APLICACIÓN
═══════════════════════════════════════════════════════════════

Es un marketplace de eventos para la ciudad de Manta, Ecuador. Conecta a dos públicos
que hoy se encuentran por Instagram y WhatsApp:

- Quien busca un plan (conciertos, gastronomía, deporte, teatro, fiestas, talleres).
- Quien organiza esos eventos (bares, promotores, centros culturales, negocios locales).

El nombre actual es provisional. El diseño no debe depender de él.

Contexto de mercado que importa para el diseño:
- Ecuador está dolarizado. Los precios van en dólares, sin conversión ni riesgo cambiario.
- Es una ciudad costera, mediana. Muchos eventos son al aire libre, de noche, en el malecón.
- El público es mayoritariamente joven y usa el móvil como único dispositivo.
- La competencia local es informal: publicaciones de Instagram y transferencias bancarias.
  La aplicación gana si transmite CONFIANZA y ORDEN frente a esa informalidad.

═══════════════════════════════════════════════════════════════
2. LA LÓGICA DE NEGOCIO (lo esencial)
═══════════════════════════════════════════════════════════════

── 2.1 Cuatro niveles de acceso ─────────────────────────────

El principio rector es PEDIR TARDE, NO PRONTO. Nunca se bloquea la app con un muro de
registro. Cada nivel solo pide lo que necesita para el paso siguiente.

NIVEL 1 · INVITADO (sin cuenta)
  Puede: ver la portada, explorar el catálogo, buscar y filtrar, abrir el detalle
  completo de cualquier evento, ver precio, ubicación y reseñas.
  No puede: comprar, guardar favoritos, dejar reseñas, publicar.
  → La app se abre directamente aquí. Sin pantalla de bienvenida obligatoria.

NIVEL 2 · CLIENTE REGISTRADO
  Se le pide cuenta solo cuando intenta comprar o guardar algo.
  Datos: nombre, correo, cédula, celular, fecha de nacimiento (obligatorio 18+),
  ciudad y contraseña.
  Puede: comprar entradas, guardar favoritos, dejar reseñas, ver su historial.

NIVEL 3 · ORGANIZADOR PENDIENTE
  Se registra aportando además: nombre del local o empresa, RUC (13 dígitos, obligatorio
  para facturar), dirección del local, tipo de eventos, fotos del local, y opcionalmente
  su web o red social.
  Puede: todo lo del cliente.
  NO puede: publicar eventos todavía. Su cuenta queda «en revisión».
  → Este estado intermedio necesita comunicarse con claridad y sin sensación de castigo.
    La persona ya dio sus datos y está esperando. El diseño debe explicarle en qué punto
    está y qué falta.

NIVEL 4 · ORGANIZADOR APROBADO
  Un administrador ha revisado sus datos y su local.
  Puede: publicar eventos, vender entradas, ver ventas y asistentes, validar el acceso
  escaneando códigos QR en la puerta.

Existe además un ADMINISTRADOR que revisa las solicitudes de organizador: ve los datos,
las fotos del local, y aprueba o rechaza indicando el motivo.

── 2.2 Reglas que no se negocian ────────────────────────────

- Una entrada = un código QR único. Se valida una sola vez. Un segundo escaneo debe
  fallar de forma inequívoca, de un vistazo, en la puerta y de noche.
- El aforo es real: no se pueden vender más entradas que la capacidad del evento.
- Solo el organizador dueño de un evento (o un administrador) puede editarlo o borrarlo.
- Los eventos gratuitos son un tipo de primera clase, no un caso raro: son el motor
  de captación y deben verse bien.
- Nadie ve la cédula ni el RUC completos de otra persona. Se muestran enmascarados.

── 2.3 Cómo gana dinero ─────────────────────────────────────

El núcleo es COMISIÓN POR ENTRADA: entre el 5 % y el 12 % más una cantidad fija por
transacción. La paga el comprador y va DESGLOSADA de forma visible: «$10,00 + $1,20 de
gestión». Esto tiene consecuencia directa en el diseño: la pantalla de compra debe
mostrar el desglose sin que parezca un cargo escondido, porque de la percepción de
honestidad depende la conversión.

Los eventos gratuitos tienen comisión cero.

Vías secundarias, en orden de llegada:
- VISIBILIDAD PAGADA: el organizador paga por aparecer destacado en la portada. Necesita
  un tratamiento visual claramente distinto, pero honesto: debe notarse que está
  promocionado sin que parezca publicidad barata.
- SUSCRIPCIÓN para organizadores (planes Gratis / Pro / Business) con comisión reducida.
- COMPLEMENTOS del evento: mesas VIP, consumiciones, transporte.

── 2.4 Los cinco flujos críticos ────────────────────────────

1. DESCUBRIR
   Portada organizada en secciones temáticas, no en un listado infinito:
   «Hoy», «Destacados», «Mejor valorados», «Entrada libre», «Esta semana»,
   «Los más vendidos». Cada sección solo aparece si tiene eventos reales.

2. BUSCAR
   Pantalla propia con filtros por categoría, precio y fecha, y búsqueda por texto.

3. COMPRAR
   Detalle del evento → elegir cantidad → iniciar sesión si hace falta → pagar →
   recibir la entrada con su QR. Es donde se gana o se pierde el dinero.

4. ENTRAR AL EVENTO
   El asistente muestra su QR. El organizador lo escanea. Respuesta inmediata y
   legible: válida, ya utilizada, o no pertenece a este evento.

5. GESTIONAR (organizador)
   Publicar un evento, ver cuánto ha vendido, quién asiste, y validar en la puerta.

═══════════════════════════════════════════════════════════════
3. RESTRICCIONES DE DISEÑO (obligatorias)
═══════════════════════════════════════════════════════════════

REGLA DE ORO: CERO ICONOGRAFÍA. Ningún emoji, ninguna librería de iconos, ningún
pictograma SVG. Toda la jerarquía se construye con TIPOGRAFÍA, pesos de fuente,
espacio en blanco, color y formas geométricas simples (líneas, puntos, rectángulos
redondeados). Está permitido usar caracteres tipográficos como › ‹ • ✓ → ★ ♥.

Esta restricción es deliberada: busca una estética editorial y de lujo, no la de una
aplicación genérica llena de iconitos de colores.

PALETA:
- Fondo general: blanco hueso #F7F7F2
- Superficies: blanco #FFFFFF
- Acento suave: celeste #A2D2FF
- Llamadas a la acción y destacados: rojo coral #E63946
- Textos: gris carbón casi negro para titulares, gris medio para secundarios
- Bordes: gris muy claro #EAEAEA, de un píxel

Todo par de color texto/fondo debe cumplir WCAG AA (4,5:1 en texto pequeño). Indica en
tu propuesta los ratios de los pares que introduzcas.

TONO: sobrio, cálido y confiable. Cercano a Airbnb o a la app de Apple Music por su uso
del espacio en blanco y la tipografía grande, NO a una app de cupones ni a una red social.

TÉCNICO: React Native con Expo. Evita proponer efectos que no existan en móvil nativo.

═══════════════════════════════════════════════════════════════
4. QUÉ QUIERO QUE ME ENTREGUES
═══════════════════════════════════════════════════════════════

TRES direcciones visuales claramente diferenciadas entre sí. No tres variaciones del
mismo tema: tres apuestas distintas. Por ejemplo, una editorial y tipográfica, otra
más densa y orientada al dato, otra más atmosférica y basada en fotografía.

Para cada dirección, entrégame:

A. Un nombre y un párrafo que explique la apuesta y a quién convence.

B. El diseño de estas cinco pantallas, descrito con suficiente detalle para poder
   implementarlo (jerarquía, tamaños relativos, espaciado, comportamiento):
   1. Portada con las secciones temáticas
   2. Detalle de un evento, con el precio y el desglose de la comisión
   3. Compra y confirmación con el código QR
   4. Búsqueda con sus filtros
   5. Panel del organizador con sus ventas

C. Cómo resuelve los tres momentos difíciles:
   - El aviso de «cuenta en revisión» del organizador pendiente
   - Un evento destacado pagado, que debe distinguirse sin engañar
   - El resultado del escaneo del QR en la puerta, de noche y con prisa

D. Qué sacrifica esa dirección. Toda decisión de diseño renuncia a algo, y quiero
   saber a qué renuncia cada una.

Sé concreto. Prefiero una descripción precisa de una pantalla a adjetivos sobre la
sensación que transmite.
```

---

## Cómo usarlo

1. Copia todo lo que hay dentro del bloque de arriba.
2. Pégalo en la IA que prefieras.
3. Si la herramienta genera imágenes, pídele las pantallas de una en una: los generadores
   de imagen pierden coherencia cuando se les piden cinco composiciones a la vez.
4. Cuando elijas una dirección, pídele que la aplique al resto de pantallas antes de
   pasar a implementarla.

## Qué NO incluye este prompt, a propósito

- **La pasarela de pagos no está construida.** El prompt describe el desglose de la
  comisión porque el diseño debe contemplarlo, pero hoy la compra no cobra dinero.
- **La marca es provisional.** No se pide un logotipo, para no atar el diseño a un
  nombre que va a cambiar.
- **Las notificaciones push no existen** todavía. Se han dejado fuera para que la IA no
  diseñe pantallas que no se pueden alimentar con datos reales.
