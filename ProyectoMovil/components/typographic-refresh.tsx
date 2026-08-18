import React from "react";
import { StyleSheet, Text } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";

import { Space, Type } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";
import { BRAND_NAME } from "@/components/brand-splash";

/** Desplazamiento al que la marca queda completamente visible. */
export const REFRESH_THRESHOLD = 90;

interface Props {
  /** Desplazamiento vertical de la lista, en negativo al arrastrar. */
  scrollY: SharedValue<number>;
  refreshing: boolean;
}

/**
 * Indicador de recarga puramente tipografico.
 *
 * Sustituye al `RefreshControl` nativo, que dibuja una rueda: aqui la marca se
 * revela a medida que se arrastra. Se coloca **detras** de la lista, de modo
 * que aparece por debajo del contenido al separarlo del borde.
 */
export function TypographicRefresh({ scrollY, refreshing }: Props) {
  const colors = useAppColors();
  const styles = getStyles(colors);

  const marcaStyle = useAnimatedStyle(() => {
    // Solo cuenta el arrastre hacia abajo, que da desplazamiento negativo.
    const arrastre = Math.max(0, -scrollY.value);

    return {
      opacity: refreshing
        ? 1
        : interpolate(arrastre, [10, REFRESH_THRESHOLD], [0, 1], Extrapolation.CLAMP),
      transform: [
        {
          scale: interpolate(
            arrastre,
            [0, REFRESH_THRESHOLD],
            [0.9, 1],
            Extrapolation.CLAMP,
          ),
        },
      ],
    };
  });

  const textoStyle = useAnimatedStyle(() => {
    const arrastre = Math.max(0, -scrollY.value);

    return {
      opacity: refreshing
        ? 1
        : interpolate(
            arrastre,
            [REFRESH_THRESHOLD * 0.6, REFRESH_THRESHOLD],
            [0, 1],
            Extrapolation.CLAMP,
          ),
    };
  });

  return (
    <Animated.View pointerEvents="none" style={styles.container}>
      <Animated.View style={marcaStyle}>
        <Text style={styles.brand}>{BRAND_NAME}</Text>
      </Animated.View>
      <Animated.View style={textoStyle}>
        <Text style={styles.hint}>Buscando nuevas experiencias...</Text>
      </Animated.View>
    </Animated.View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: REFRESH_THRESHOLD + 40,
      alignItems: "center",
      justifyContent: "center",
      paddingTop: Space.lg,
    },
    brand: {
      ...Type.title,
      color: colors.heading,
      letterSpacing: -0.5,
    },
    hint: {
      ...Type.caption,
      color: colors.secondaryText,
      marginTop: Space.xs,
      letterSpacing: 0.3,
    },
  });
