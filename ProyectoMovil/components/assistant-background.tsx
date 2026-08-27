import React from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";

import { useAppTheme } from "@/src/context/theme-context";

/**
 * Fondo propio de la pantalla del asistente.
 *
 * Tapa la fotografia de Manta a proposito: el asistente es la unica parte de
 * la aplicacion que no muestra un catalogo, y darle un fondo distinto avisa de
 * que aqui se hace otra cosa.
 *
 * Es un degradado radial centrado justo donde se posa el orbe, de modo que la
 * pantalla parezca iluminada **por el**. Va quieto: la unica cosa que se mueve
 * aqui es el orbe, y si el fondo tambien respirase dejaria de notarse.
 *
 * El degradado se dibuja en coordenadas reales (`userSpaceOnUse`) en lugar de
 * porcentajes porque los porcentajes en gradientes de react-native-svg no se
 * resuelven igual en las dos plataformas.
 */
export function AssistantBackground() {
  const { effectiveMode } = useAppTheme();
  const oscuro = effectiveMode === "dark";
  const { width, height } = useWindowDimensions();

  const paradas = oscuro
    ? ["#1C232E", "#151A22", "#0E1218"]
    : ["#FFFFFF", "#F4F8FD", "#E9F1FA"];

  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: paradas[2] }]}
      pointerEvents="none"
    >
      <Svg width={width} height={height}>
        <Defs>
          <RadialGradient
            id="fondoAsistente"
            cx={width * 0.5}
            cy={height * 0.26}
            rx={width * 1.2}
            ry={height * 0.7}
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0" stopColor={paradas[0]} />
            <Stop offset="0.45" stopColor={paradas[1]} />
            <Stop offset="1" stopColor={paradas[2]} />
          </RadialGradient>
        </Defs>
        <Rect
          x="0"
          y="0"
          width={width}
          height={height}
          fill="url(#fondoAsistente)"
        />
      </Svg>
    </View>
  );
}
