import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { Space, Type } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";

export const BRAND_NAME = "Evenfonic";

interface Props {
  /** Se llama cuando la animacion termina de desvanecerse. */
  onFinish?: () => void;
}

/**
 * Pantalla de marca con efecto de respiracion.
 *
 * Sin logotipo ni imagen: solo el nombre. La secuencia es
 * aparecer -> respirar -> desvanecer, con escalas muy contenidas (1 a 1.04)
 * para que se perciba como respiracion y no como un zoom.
 */
export function BrandSplash({ onFinish }: Props) {
  const colors = useAppColors();
  const styles = getStyles(colors);

  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.96);
  const tagline = useSharedValue(0);

  useEffect(() => {
    const suave = { duration: 900, easing: Easing.bezier(0.22, 1, 0.36, 1) };

    opacity.value = withSequence(
      withTiming(1, suave),
      withDelay(700, withTiming(0, { duration: 500 }, (terminado) => {
        if (terminado && onFinish) {
          runOnJS(onFinish)();
        }
      })),
    );

    // La escala no vuelve a 0.96: encoger al desvanecer parece un fallo.
    scale.value = withSequence(
      withTiming(1, suave),
      withTiming(1.04, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
    );

    tagline.value = withDelay(400, withTiming(1, { duration: 700 }));

    // Red de seguridad: el splash tapa la pantalla entera, asi que no puede
    // depender solo del callback de la animacion. Si por lo que sea no llega
    // (interrupcion, remontaje, fallo del hilo de UI), se retira igual.
    const relevo = setTimeout(() => onFinish?.(), 2600);

    return () => clearTimeout(relevo);
  }, [onFinish, opacity, scale, tagline]);

  const marcaStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const taglineStyle = useAnimatedStyle(() => ({
    opacity: tagline.value * opacity.value,
  }));

  return (
    <View style={styles.container}>
      <Animated.View style={marcaStyle}>
        <Text style={styles.brand}>{BRAND_NAME}</Text>
      </Animated.View>
      <Animated.View style={taglineStyle}>
        <Text style={styles.tagline}>EXPERIENCIAS EN MANTA</Text>
      </Animated.View>
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.background,
    },
    brand: {
      ...Type.hero,
      color: colors.heading,
      // El espaciado entre letras es lo que da el aire corporativo.
      letterSpacing: -1.2,
    },
    tagline: {
      ...Type.caption,
      color: colors.secondaryText,
      letterSpacing: 3,
      marginTop: Space.sm,
    },
  });
