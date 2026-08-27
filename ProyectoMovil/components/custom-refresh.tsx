import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { Fuente, Space, Type } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";
import { BRAND_NAME } from "@/components/brand-splash";

/**
 * Alto que ocupa el indicador y, por tanto, el hueco que se abre al recargar.
 */
export const REFRESH_HEIGHT = 96;

/** Desplazamiento a partir del cual el gesto se considera completo. */
const UMBRAL = 72;

/**
 * Estilo del hueco superior que sostiene el indicador.
 *
 * Este hook es la clave del arreglo. Antes el indicador vivia solo detras de la
 * lista, de modo que **solo se veia mientras el dedo mantenia el contenido
 * separado del borde**: al soltar, la lista volvia a su sitio y tapaba la
 * animacion justo cuando empezaba a cargar. Ahora, mientras `refreshing` sea
 * cierto, este hueco se mantiene abierto por si mismo y se cierra con una
 * transicion cuando la carga termina.
 */
export function useRefreshSpacerStyle(refreshing: boolean) {
  const altura = useSharedValue(0);

  useEffect(() => {
    altura.value = withTiming(refreshing ? REFRESH_HEIGHT : 0, {
      duration: refreshing ? 240 : 320,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    });
  }, [refreshing, altura]);

  return useAnimatedStyle(() => ({ height: altura.value }));
}

interface Props {
  /** Desplazamiento vertical de la lista, en negativo al arrastrar. */
  scrollY: SharedValue<number>;
  refreshing: boolean;
}

/**
 * Indicador de recarga puramente tipografico.
 *
 * No dibuja rueda ni pictograma: la marca aparece a medida que se arrastra y,
 * durante la carga, late sola —una oscilacion suave de opacidad y escala— sin
 * que haya que sostener la pantalla. Una regla fina mide el avance del gesto.
 *
 * Los mensajes van superpuestos y se cruzan por opacidad en vez de cambiarse
 * con estado de React: alternar el texto obligaria a saltar al hilo de JS en
 * mitad del gesto, que es justo donde se nota un tiron.
 */
export function CustomRefresh({ scrollY, refreshing }: Props) {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const latido = useSharedValue(1);

  useEffect(() => {
    if (!refreshing) {
      // Sin cancelar, la repeticion sigue viva en el hilo de UI y el siguiente
      // arrastre arranca con la marca a media oscilacion.
      cancelAnimation(latido);
      latido.value = withTiming(1, { duration: 200 });
      return;
    }

    latido.value = withRepeat(
      withSequence(
        withTiming(0.45, { duration: 720, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 720, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [refreshing, latido]);

  const marcaStyle = useAnimatedStyle(() => {
    // Solo cuenta el arrastre hacia abajo, que da desplazamiento negativo.
    const arrastre = Math.max(0, -scrollY.value);

    // Durante la carga manda el latido; antes, el avance del gesto.
    const opacidad = refreshing
      ? latido.value
      : interpolate(arrastre, [8, UMBRAL], [0, 1], Extrapolation.CLAMP);

    const escala = refreshing
      ? 0.97 + latido.value * 0.03
      : interpolate(arrastre, [0, UMBRAL], [0.94, 1], Extrapolation.CLAMP);

    return {
      opacity: opacidad,
      transform: [{ scale: escala }],
    };
  });

  /** Regla que mide el avance del gesto. Durante la carga queda llena. */
  const reglaStyle = useAnimatedStyle(() => {
    const arrastre = Math.max(0, -scrollY.value);
    const avance = refreshing
      ? 1
      : interpolate(arrastre, [0, UMBRAL], [0, 1], Extrapolation.CLAMP);

    return {
      opacity: refreshing ? latido.value : avance,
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
            [UMBRAL * 0.3, UMBRAL * 0.6, UMBRAL * 0.94],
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
        : interpolate(arrastre, [UMBRAL * 0.94, UMBRAL], [0, 1], Extrapolation.CLAMP),
    };
  });

  const cargando = useAnimatedStyle(() => ({ opacity: refreshing ? 1 : 0 }));

  return (
    <View pointerEvents="none" style={styles.container}>
      <Animated.Text style={[styles.brand, marcaStyle]}>
        {BRAND_NAME}
      </Animated.Text>

      <Animated.View style={[styles.regla, reglaStyle]} />

      {/* Caja de alto fijo: los tres mensajes se solapan, asi que ninguno
          desplaza el contenido de debajo al aparecer. */}
      <View style={styles.mensajes}>
        <Animated.Text style={[styles.hint, desliza]}>
          Desliza para actualizar
        </Animated.Text>
        <Animated.Text style={[styles.hint, suelta]}>
          Suelta para actualizar
        </Animated.Text>
        <Animated.Text style={[styles.hint, cargando]}>
          Buscando nuevas experiencias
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
      height: REFRESH_HEIGHT,
      alignItems: "center",
      justifyContent: "center",
    },
    brand: {
      ...Type.heading,
      fontFamily: Fuente.extra,
      color: colors.heading,
      letterSpacing: -0.9,
    },
    /** Unico trazo de color del indicador. */
    regla: {
      height: 2,
      width: 44,
      borderRadius: 1,
      backgroundColor: colors.accentSoft,
      marginTop: Space.sm,
    },
    mensajes: {
      height: 16,
      marginTop: Space.sm,
      justifyContent: "center",
    },
    hint: {
      ...Type.caption,
      color: colors.secondaryText,
      position: "absolute",
      alignSelf: "center",
      textAlign: "center",
      width: 240,
    },
  });
