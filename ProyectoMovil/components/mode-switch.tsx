import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { Space, Type } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";

export type AppMode = "asistir" | "organizar";

/** Relleno del contenedor. Se necesita tambien para calcular el realce. */
const RELLENO = 3;

interface Props {
  /** En que area esta el usuario ahora mismo. */
  mode: AppMode;
}

/**
 * Interruptor entre las dos caras de la aplicacion.
 *
 * Antes se entraba al panel desde una fila del perfil y se salia desde otra
 * fila de los ajustes del organizador, con dos disenos distintos para la misma
 * accion. Aqui el control es **el mismo en las dos direcciones** y esta a la
 * vista, de modo que cambiar de cara no obliga a recordar por donde se entro.
 *
 * Se muestra a quien tiene rol de organizador o de administrador, **incluso si
 * su solicitud sigue en revision**: esa persona necesita entrar a su panel para
 * ver en que estado esta. Lo que la aprobacion decide es si puede publicar, y
 * eso lo gobierna `canPublish` dentro del panel, no este interruptor.
 *
 * A un cliente no se le muestra: no tiene nada al otro lado.
 */
export function ModeSwitch({ mode }: Props) {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const router = useRouter();
  const { user } = useAuth();

  // Se mide el contenedor en vez de usar porcentajes: el relleno de 3 px
  // desplaza las mitades, y un `left: 50%` dejaria el realce descuadrado.
  const [anchoMitad, setAnchoMitad] = useState(0);
  const posicion = useSharedValue(0);

  useEffect(() => {
    posicion.value = withTiming(mode === "organizar" ? anchoMitad : 0, {
      duration: 260,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    });
  }, [mode, anchoMitad, posicion]);

  const medir = (evento: LayoutChangeEvent) => {
    const mitad = (evento.nativeEvent.layout.width - RELLENO * 2) / 2;

    setAnchoMitad((actual) => (actual === mitad ? actual : mitad));
  };

  const realceStyle = useAnimatedStyle(() => ({
    width: anchoMitad,
    transform: [{ translateX: posicion.value }],
  }));

  const tienePanel = user?.role === "organizador" || user?.role === "admin";

  if (!tienePanel) {
    return null;
  }

  const irA = (destino: AppMode) => {
    if (destino === mode) {
      return;
    }

    // `replace`, no `push`: son dos caras de la misma sesion, no dos pasos de
    // un recorrido. Apilarlas dejaria un boton de volver que reabre el area
    // que el usuario acaba de cerrar.
    router.replace(destino === "organizar" ? "/organizer" : "/(tabs)");
  };

  return (
    <View style={styles.contenedor} onLayout={medir}>
      {anchoMitad > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.realce, realceStyle]}
        />
      ) : null}

      <Pressable
        style={styles.opcion}
        onPress={() => irA("asistir")}
        accessibilityRole="button"
        accessibilityState={{ selected: mode === "asistir" }}
        accessibilityLabel="Ver la aplicación como asistente"
      >
        <Text
          style={[styles.texto, mode === "asistir" && styles.textoActivo]}
          numberOfLines={1}
        >
          ASISTIR
        </Text>
      </Pressable>

      <Pressable
        style={styles.opcion}
        onPress={() => irA("organizar")}
        accessibilityRole="button"
        accessibilityState={{ selected: mode === "organizar" }}
        accessibilityLabel="Ir a mi panel de organizador"
      >
        <Text
          style={[styles.texto, mode === "organizar" && styles.textoActivo]}
          numberOfLines={1}
        >
          ORGANIZAR
        </Text>
      </Pressable>
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    contenedor: {
      flexDirection: "row",
      backgroundColor: colors.searchBackground,
      borderRadius: 999,
      padding: RELLENO,
      marginBottom: Space.md,
      overflow: "hidden",
    },
    /** Relleno de la mitad activa. Su ancho lo fija la medicion del contenedor. */
    realce: {
      position: "absolute",
      top: RELLENO,
      bottom: RELLENO,
      left: RELLENO,
      borderRadius: 999,
      backgroundColor: colors.heading,
    },
    opcion: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: Space.sm + 1,
    },
    texto: {
      ...Type.overline,
      fontSize: 10.5,
      color: colors.secondaryText,
    },
    textoActivo: { color: colors.onHeading },
  });
