import React from "react";
import { StyleSheet, View } from "react-native";

import { useAppColors } from "@/src/context/theme-context";

/**
 * Suelo de la aplicacion.
 *
 * Antes esto pintaba la fotografia de Manta en **todas** las pantallas. Ya no:
 * la foto pasa a ser una banda anclada arriba y solo en las pantallas que la
 * merecen, que monta `PhotoBand`. La regla del sistema es que la fotografia
 * marca *donde estas*, no por donde pasas.
 *
 * Este componente sigue existiendo, y sigue siendo necesario, porque los dos
 * temas de navegacion declaran `background: "transparent"`. Si nadie pinta el
 * suelo, lo que se ve por debajo es el negro del sistema.
 *
 * Va montado una sola vez en el layout raiz, detras del navegador.
 */
export function AppBackground() {
  const colors = useAppColors();

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]}
    />
  );
}
