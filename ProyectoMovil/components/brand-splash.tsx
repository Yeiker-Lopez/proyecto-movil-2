import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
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

/** Retardo entre la entrada de una letra y la siguiente, en milisegundos. */
const RETARDO_POR_LETRA = 55;

/** Momento en que la marca ya esta completa y puede empezar la salida. */
const MARCA_COMPLETA = BRAND_NAME.length * RETARDO_POR_LETRA + 420;

interface Props {
  /** Se llama cuando la animacion termina de desvanecerse. */
  onFinish?: () => void;
}

/**
 * Una letra de la marca, con su propia entrada.
 *
 * Va en un componente aparte porque cada letra necesita su propio valor
 * compartido: los hooks no pueden crearse dentro de un `map`.
 */
function Letra({ caracter, indice }: { caracter: string; indice: number }) {
  const colors = useAppColors();
  const progreso = useSharedValue(0);

  useEffect(() => {
    progreso.value = withDelay(
      indice * RETARDO_POR_LETRA,
      withTiming(1, {
        duration: 620,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
      }),
    );
  }, [indice, progreso]);

  const style = useAnimatedStyle(() => ({
    opacity: progreso.value,
    // Cada letra sube a su sitio. El recorrido es corto a proposito: mas
    // distancia se leeria como un rebote y no como una composicion que asienta.
    transform: [{ translateY: (1 - progreso.value) * 18 }],
  }));

  return (
    <Animated.Text
      style={[
        style,
        { ...Type.hero, color: colors.heading, letterSpacing: -1.2 },
      ]}
    >
      {caracter}
    </Animated.Text>
  );
}

/**
 * Pantalla de marca.
 *
 * Sin logotipo ni imagen: la marca se escribe letra a letra, una regla fina la
 * subraya extendiendose de izquierda a derecha y el lema aparece al final
 * cerrando su espaciado. Toda la jerarquia es tipografica, en coherencia con
 * el resto de la interfaz.
 */
export function BrandSplash({ onFinish }: Props) {
  const colors = useAppColors();
  const styles = getStyles(colors);

  const salida = useSharedValue(1);
  const regla = useSharedValue(0);
  const lema = useSharedValue(0);

  useEffect(() => {
    // La regla se dibuja mientras aun caen las ultimas letras: esperar a que
    // terminen dejaba un hueco muerto que alargaba la espera sin aportar nada.
    regla.value = withDelay(
      MARCA_COMPLETA * 0.45,
      withTiming(1, { duration: 620, easing: Easing.out(Easing.cubic) }),
    );

    lema.value = withDelay(
      MARCA_COMPLETA * 0.7,
      withTiming(1, { duration: 560 }),
    );

    salida.value = withSequence(
      withTiming(1, { duration: MARCA_COMPLETA }),
      withDelay(
        420,
        withTiming(0, { duration: 460 }, (terminado) => {
          if (terminado && onFinish) {
            runOnJS(onFinish)();
          }
        }),
      ),
    );

    // Red de seguridad: el splash tapa la pantalla entera, asi que no puede
    // depender solo del callback de la animacion. Si por lo que sea no llega
    // (interrupcion, remontaje, fallo del hilo de UI), se retira igual.
    const relevo = setTimeout(() => onFinish?.(), MARCA_COMPLETA + 1600);

    return () => clearTimeout(relevo);
  }, [onFinish, salida, regla, lema]);

  const salidaStyle = useAnimatedStyle(() => ({ opacity: salida.value }));

  const reglaStyle = useAnimatedStyle(() => ({
    opacity: regla.value,
    transform: [{ scaleX: regla.value }],
  }));

  const lemaStyle = useAnimatedStyle(() => ({
    opacity: lema.value,
    // El espaciado se cierra al aparecer: el lema llega abierto y asienta.
    letterSpacing: 8 - lema.value * 5,
  }));

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.centro, salidaStyle]}>
        <View style={styles.marca}>
          {BRAND_NAME.split("").map((caracter, indice) => (
            <Letra
              key={`${caracter}-${indice}`}
              caracter={caracter}
              indice={indice}
            />
          ))}
        </View>

        <Animated.View style={[styles.regla, reglaStyle]} />

        <Animated.Text style={[styles.lema, lemaStyle]}>
          EXPERIENCIAS EN MANTA
        </Animated.Text>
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
    centro: { alignItems: "center" },
    marca: { flexDirection: "row" },
    /** Regla fina bajo la marca. Es el unico trazo de toda la pantalla. */
    regla: {
      height: 2,
      width: 72,
      borderRadius: 1,
      backgroundColor: colors.accent,
      marginTop: Space.md,
    },
    lema: {
      ...Type.caption,
      color: colors.secondaryText,
      marginTop: Space.md,
    },
  });
