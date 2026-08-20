import React from "react";
import { StyleSheet, View } from "react-native";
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
 * Sustituye al `RefreshControl` nativo, que dibuja una rueda. Aqui la marca se
 * revela a medida que se arrastra, una regla fina mide cuanto falta y el texto
 * cambia al llegar al umbral. Se coloca **detras** de la lista, de modo que
 * aparece por debajo del contenido al separarlo del borde.
 *
 * Los tres mensajes van superpuestos y se cruzan por opacidad en vez de
 * intercambiarse con estado de React: cambiar de texto obligaria a saltar al
 * hilo de JS en mitad del gesto, que es justo donde se nota un tiron.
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
        : interpolate(
            arrastre,
            [10, REFRESH_THRESHOLD],
            [0, 1],
            Extrapolation.CLAMP,
          ),
      transform: [
        {
          scale: interpolate(
            arrastre,
            [0, REFRESH_THRESHOLD],
            [0.92, 1],
            Extrapolation.CLAMP,
          ),
        },
      ],
      // El espaciado se cierra conforme se completa el gesto: es la senal de
      // que la marca esta «asentando» y de que ya se puede soltar.
      letterSpacing: interpolate(
        arrastre,
        [0, REFRESH_THRESHOLD],
        [4, -0.5],
        Extrapolation.CLAMP,
      ),
    };
  });

  /** Regla que mide el avance del gesto. Al recargar queda llena. */
  const reglaStyle = useAnimatedStyle(() => {
    const arrastre = Math.max(0, -scrollY.value);
    const avance = refreshing
      ? 1
      : interpolate(arrastre, [0, REFRESH_THRESHOLD], [0, 1], Extrapolation.CLAMP);

    return {
      opacity: avance,
      transform: [{ scaleX: avance }],
    };
  });

  const desliza = useAnimatedStyle(() => {
    const arrastre = Math.max(0, -scrollY.value);

    return {
      opacity: refreshing
        ? 0
        : interpolate(
            arrastre,
            [REFRESH_THRESHOLD * 0.35, REFRESH_THRESHOLD * 0.6, REFRESH_THRESHOLD * 0.92],
            [0, 1, 0],
            Extrapolation.CLAMP,
          ),
    };
  });

  const suelta = useAnimatedStyle(() => {
    const arrastre = Math.max(0, -scrollY.value);

    return {
      opacity: refreshing
        ? 0
        : interpolate(
            arrastre,
            [REFRESH_THRESHOLD * 0.92, REFRESH_THRESHOLD],
            [0, 1],
            Extrapolation.CLAMP,
          ),
    };
  });

  const buscando = useAnimatedStyle(() => ({ opacity: refreshing ? 1 : 0 }));

  return (
    <View pointerEvents="none" style={styles.container}>
      <Animated.Text style={[styles.brand, marcaStyle]}>
        {BRAND_NAME}
      </Animated.Text>

      <Animated.View style={[styles.regla, reglaStyle]} />

      {/* Caja de altura fija: los tres mensajes se solapan, asi que ninguno
          desplaza al contenido de debajo al aparecer. */}
      <View style={styles.mensajes}>
        <Animated.Text style={[styles.hint, desliza]}>
          Desliza para actualizar
        </Animated.Text>
        <Animated.Text style={[styles.hint, suelta]}>
          Suelta para actualizar
        </Animated.Text>
        <Animated.Text style={[styles.hint, buscando]}>
          Buscando nuevas experiencias…
        </Animated.Text>
      </View>
    </View>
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
      height: REFRESH_THRESHOLD + 48,
      alignItems: "center",
      justifyContent: "center",
      paddingTop: Space.lg,
    },
    brand: {
      ...Type.title,
      color: colors.heading,
    },
    regla: {
      height: 2,
      width: 56,
      borderRadius: 1,
      backgroundColor: colors.accent,
      marginTop: Space.sm,
    },
    mensajes: {
      height: 18,
      marginTop: Space.sm,
      justifyContent: "center",
    },
    hint: {
      ...Type.caption,
      color: colors.secondaryText,
      letterSpacing: 0.3,
      position: "absolute",
      alignSelf: "center",
      // `whiteSpace` no existe en React Native: los mensajes superpuestos se
      // centran con `alignSelf` y cada uno ocupa su ancho natural.
      textAlign: "center",
      width: 240,
    },
  });
