import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Fuente, Space, Type } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";

interface Props {
  /** Ciudad que se muestra en la pildora. */
  ciudad: string;
  onPressUbicacion: () => void;
  onPressBuscar: () => void;
}

/**
 * Cabecera de la portada, sobre la banda fotografica.
 *
 * Los tres elementos van apilados y no en una fila: la pildora de ubicacion,
 * el titular en blanco sobre la foto y el buscador, que flota sobre el borde
 * inferior de la banda. Ese solape es lo que cose la fotografia con el
 * contenido; sin el, la foto parece pegada encima de la pagina.
 *
 * El buscador no es un campo de texto sino un acceso: la busqueda de verdad
 * vive en «Explorar», con sus filtros y su paginacion.
 */
export function HomeHeader({ ciudad, onPressUbicacion, onPressBuscar }: Props) {
  const colors = useAppColors();
  const styles = getStyles(colors);

  return (
    <View style={styles.bloque}>
      <Pressable
        onPress={onPressUbicacion}
        style={styles.ubicacion}
        accessibilityRole="button"
        accessibilityLabel={`Ubicación actual: ${ciudad}. Tocar para cambiar`}
      >
        <Ionicons name="location" size={14} color="#FFFFFF" />
        <Text style={styles.ubicacionTexto} numberOfLines={1}>
          {ciudad}
        </Text>
      </Pressable>

      <Text style={styles.titular}>Lo que pasa{"\n"}en Manta</Text>

      <Pressable
        onPress={onPressBuscar}
        style={styles.buscador}
        accessibilityRole="search"
        accessibilityLabel="Buscar eventos"
      >
        <Ionicons name="search" size={17} color={colors.secondaryText} />
        <Text style={styles.buscadorTexto} numberOfLines={1}>
          Busca eventos, lugares...
        </Text>
      </Pressable>
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    bloque: {
      paddingHorizontal: Space.lg,
      paddingBottom: Space.md,
    },
    /**
     * Cristal **ahumado**, no claro.
     *
     * Un velo blanco translucido aclara la foto que tiene debajo y hunde el
     * contraste del texto blanco hasta 3.2:1. Oscureciendo en lugar de aclarar,
     * el mismo texto sube a 7.3:1 sobre el pixel mas claro que admite la banda.
     */
    ubicacion: {
      alignSelf: "flex-start",
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.32)",
      backgroundColor: "rgba(10,16,26,0.30)",
      paddingHorizontal: Space.sm + 4,
      paddingVertical: Space.sm + 1,
    },
    ubicacionTexto: {
      ...Type.caption,
      fontFamily: Fuente.negrita,
      color: "#FFFFFF",
    },
    /**
     * Blanco fijo, no `colors.heading`: cae sobre la fotografia en los dos
     * temas y la fotografia no cambia con el tema. El velo de la banda esta
     * calculado para que este blanco de 4.83:1 sobre su peor pixel.
     */
    titular: {
      fontSize: 29,
      lineHeight: 34,
      fontWeight: "800",
      fontFamily: Fuente.extra,
      letterSpacing: -1,
      color: "#FFFFFF",
      marginTop: Space.md,
      marginBottom: Space.lg,
    },
    /** Opaco y con sombra: flota sobre el borde de la banda. */
    buscador: {
      flexDirection: "row",
      alignItems: "center",
      gap: Space.sm,
      borderRadius: 18,
      backgroundColor: colors.background,
      paddingHorizontal: Space.md,
      paddingVertical: Space.md - 2,
      shadowColor: "#0A1E32",
      shadowOpacity: 0.18,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
      elevation: 6,
    },
    buscadorTexto: {
      ...Type.caption,
      fontSize: 13.5,
      color: colors.secondaryText,
      flexShrink: 1,
    },
  });
