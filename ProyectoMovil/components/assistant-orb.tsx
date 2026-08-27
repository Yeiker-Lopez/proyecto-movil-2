import React, { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { usePreferences } from "@/src/context/preferences-context";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
} from "react-native-svg";

interface AssistantOrbProps {
  /** Lado en puntos. El latido se escala solo. */
  size: number;
  /** Late mas rapido mientras el asistente busca. */
  pensando?: boolean;
}

/**
 * La presencia del asistente.
 *
 * ─────────────────────────────────────────────────────────────────────────
 *  CUANDO EXISTA EL LOGO DEFINITIVO
 *  Sustituir el bloque <Svg>...</Svg> por:
 *
 *      <Image
 *        source={require("@/assets/images/logo.png")}
 *        style={{ width: size, height: size }}
 *        resizeMode="contain"
 *      />
 *
 *  y no tocar nada mas. El latido, el tamano y el resplandor viven fuera del
 *  dibujo a proposito, asi que se quedan igual con el logo dentro.
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Mientras tanto es una esfera con los dos colores de la marca: celeste abajo
 * a la izquierda, coral abajo a la derecha y un brillo blanco arriba, que es
 * lo que hace que se lea como un volumen y no como un circulo pintado.
 */
export function AssistantOrb({ size, pensando = false }: AssistantOrbProps) {
  const { reducirAnimaciones } = usePreferences();
  const latido = useSharedValue(0);

  useEffect(() => {
    // Con las animaciones reducidas el orbe se queda quieto en su tamano de
    // reposo. Sigue estando: lo que se apaga es el movimiento, no la marca.
    if (reducirAnimaciones) {
      cancelAnimation(latido);
      latido.value = 0;
      return;
    }

    // Se reinicia al cambiar de ritmo: `withRepeat` no cambia de duracion a
    // mitad de ciclo, hay que volver a lanzarlo.
    cancelAnimation(latido);
    latido.value = 0;
    latido.value = withRepeat(
      withTiming(1, {
        duration: pensando ? 1500 : 7000,
        easing: Easing.inOut(Easing.quad),
      }),
      -1,
      // Ida y vuelta: sin esto salta a su posicion inicial en cada ciclo.
      true,
    );

    return () => cancelAnimation(latido);
  }, [latido, pensando, reducirAnimaciones]);

  const respiracion = useAnimatedStyle(() => ({
    transform: [
      { scale: 1 + latido.value * 0.045 },
      { translateY: -latido.value * size * 0.05 },
    ],
  }));

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          // El resplandor va en el contenedor, no en el dibujo: asi acompana
          // al latido en lugar de quedarse quieto detras.
          shadowColor: "#D64040",
          shadowOpacity: 0.2,
          shadowRadius: size * 0.34,
          shadowOffset: { width: 0, height: size * 0.12 },
          elevation: 8,
        },
        respiracion,
      ]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={{ width: size, height: size, borderRadius: size / 2 }}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id="orbeBase" x1="12%" y1="0%" x2="88%" y2="100%">
              <Stop offset="0" stopColor="#BEDDFB" />
              <Stop offset="1" stopColor="#F5C3BC" />
            </LinearGradient>
            <RadialGradient
              id="orbeCeleste"
              cx="30"
              cy="66"
              rx="62"
              ry="62"
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0" stopColor="#A2D2FF" stopOpacity="0.95" />
              <Stop offset="1" stopColor="#A2D2FF" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient
              id="orbeCoral"
              cx="68"
              cy="74"
              rx="55"
              ry="55"
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0" stopColor="#F2685F" stopOpacity="0.9" />
              <Stop offset="1" stopColor="#F2685F" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient
              id="orbeBrillo"
              cx="34"
              cy="30"
              rx="42"
              ry="42"
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
          </Defs>

          {/* De abajo arriba: base, celeste, coral y por ultimo el brillo. */}
          <Circle cx="50" cy="50" r="50" fill="url(#orbeBase)" />
          <Circle cx="50" cy="50" r="50" fill="url(#orbeCeleste)" />
          <Circle cx="50" cy="50" r="50" fill="url(#orbeCoral)" />
          <Circle cx="50" cy="50" r="50" fill="url(#orbeBrillo)" />
        </Svg>
      </View>
    </Animated.View>
  );
}
