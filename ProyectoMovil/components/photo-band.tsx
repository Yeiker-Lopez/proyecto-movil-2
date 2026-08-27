import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Image, StyleSheet, useWindowDimensions, View } from "react-native";

import { useAppColors } from "@/src/context/theme-context";

/**
 * Catalogo de bandas.
 *
 * `proporcion` es la altura en fraccion del ancho de la pantalla, tomada del
 * diseno de 390 puntos. Se calcula en tiempo real en lugar de fijarse en
 * puntos para que la banda ocupe lo mismo en un telefono estrecho que en uno
 * ancho.
 *
 * `fundido` es la parte baja que se disuelve hacia el fondo de la pagina. Ese
 * degradado NO va cocido en el archivo a proposito: el color al que hay que
 * fundir cambia entre el modo claro y el oscuro, y cocerlo obligaria a tener
 * dos copias de cada imagen.
 */
const BANDAS = {
  /** Inicio y el registro con hoja. La unica alta. */
  inicio: {
    fuente: require("@/assets/images/bandas/manta-inicio.jpg"),
    proporcion: 377 / 390,
    fundido: 0.34,
  },
  /** Acceso y registro: ocupa la pantalla entera, sin fundido. */
  acceso: {
    fuente: require("@/assets/images/bandas/manta-acceso.jpg"),
    proporcion: null,
    fundido: 0,
  },
  explorar: {
    fuente: require("@/assets/images/bandas/manta-explorar.jpg"),
    proporcion: 150 / 390,
    fundido: 0.3,
  },
  entradas: {
    fuente: require("@/assets/images/bandas/manta-entradas.jpg"),
    proporcion: 150 / 390,
    fundido: 0.3,
  },
  perfil: {
    fuente: require("@/assets/images/bandas/manta-perfil.jpg"),
    proporcion: 150 / 390,
    fundido: 0.3,
  },
  organizador: {
    fuente: require("@/assets/images/bandas/manta-organizador.jpg"),
    proporcion: 150 / 390,
    fundido: 0.3,
  },
} as const;

export type BandaVariante = keyof typeof BANDAS;

/**
 * Convierte un color solido en el mismo color a opacidad cero.
 *
 * Hace falta porque `"transparent"` es negro transparente: interpolar de
 * `"transparent"` a blanco pasa por grises y deja una franja sucia a mitad del
 * degradado, muy visible en Android. Fundiendo desde el propio color a alfa 0
 * el degradado sale limpio.
 */
function aTransparente(color: string): string {
  const hex = color.replace("#", "");

  if (hex.length !== 6) {
    // Los tokens de fondo son hexadecimales solidos; si algun dia dejaran de
    // serlo, mejor un degradado feo que una excepcion en tiempo de ejecucion.
    return "rgba(0,0,0,0)";
  }

  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);

  return `rgba(${r},${g},${b},0)`;
}

/**
 * Altura real de una banda en puntos.
 *
 * Las pantallas la necesitan para bajar su cabecera: la regla del sistema dice
 * que en las franjas **no va texto sobre la foto**, asi que el titulo tiene que
 * empezar donde la banda ya se ha fundido con el fondo.
 */
export function useBandaAltura(variante: BandaVariante): number {
  const { width, height } = useWindowDimensions();
  const banda = BANDAS[variante];

  return banda.proporcion ? Math.round(width * banda.proporcion) : height;
}

interface PhotoBandProps {
  variante: BandaVariante;
}

/**
 * Banda fotografica de Manta.
 *
 * Va detras del contenido de la pantalla, anclada arriba. La regla del sistema
 * es que la fotografia marca **donde estas**, no por donde pasas: banda alta
 * en las pantallas de entrada, franja en las pestanas, y nada en los
 * recorridos (detalle, compra, formularios, ajustes).
 *
 * El velo oscuro que hace legible el texto blanco viene cocido en el archivo y
 * esta medido: 4.6:1 o mejor sobre el peor pixel de la zona del titulo.
 */
export function PhotoBand({ variante }: PhotoBandProps) {
  const colors = useAppColors();
  const { width, height: alturaPantalla } = useWindowDimensions();

  const banda = BANDAS[variante];
  const altura = banda.proporcion
    ? Math.round(width * banda.proporcion)
    : alturaPantalla;

  return (
    <View style={[styles.envoltura, { height: altura }]} pointerEvents="none">
      <Image source={banda.fuente} style={styles.imagen} resizeMode="cover" />

      {banda.fundido > 0 ? (
        <LinearGradient
          colors={[aTransparente(colors.background), colors.background]}
          style={[
            styles.fundido,
            { height: Math.round(altura * banda.fundido) },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  envoltura: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  /**
   * Medidas explicitas en vez de `absoluteFill`: con `absoluteFill` la imagen
   * se dimensiona por su relacion de aspecto intrinseca y deja una banda vacia
   * abajo. Ya paso una vez con el fondo anterior.
   */
  imagen: { width: "100%", height: "100%" },
  fundido: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
});
