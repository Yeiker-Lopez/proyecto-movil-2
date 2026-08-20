import { BlurView } from "expo-blur";
import React, { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";

import { Space, Type } from "@/constants/theme";
import { useAppColors, useAppTheme } from "@/src/context/theme-context";

/**
 * Barra de pestanas flotante, de cristal esmerilado y sin iconos.
 *
 * Ya no ocupa todo el ancho pegada al borde: es una pastilla separada de los
 * lados y del suelo, con el contenido de la pantalla desplazandose por debajo.
 * La pestana activa se marca con un realce que **se desliza** de una a otra en
 * lugar de aparecer y desaparecer, que es lo que da continuidad al cambio.
 */
export function GlassTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const colors = useAppColors();
  const { effectiveMode } = useAppTheme();
  const insets = useSafeAreaInsets();
  const styles = getStyles(colors);

  // Ancho medido de la fila. Hasta que se mide no se dibuja el realce: con
  // ancho cero apareceria en el borde izquierdo y saltaria a su sitio.
  const [anchoFila, setAnchoFila] = useState(0);

  // Respeta el mismo mecanismo con el que se ocultan pestanas al invitado:
  // `tabBarItemStyle: { display: "none" }`. El realce se posiciona sobre las
  // visibles, asi que hay que filtrarlas antes de repartir el ancho.
  const visibles = state.routes.filter((route) => {
    const itemStyle = descriptors[route.key].options.tabBarItemStyle as
      | { display?: string }
      | undefined;

    return itemStyle?.display !== "none";
  });

  const rutaActiva = state.routes[state.index];
  const indiceVisible = visibles.findIndex(
    (route) => route.key === rutaActiva?.key,
  );

  const anchoItem = visibles.length > 0 ? anchoFila / visibles.length : 0;
  const desplazamiento = useSharedValue(0);

  useEffect(() => {
    if (anchoItem <= 0 || indiceVisible < 0) {
      return;
    }

    const destino = indiceVisible * anchoItem;

    // La primera colocacion es instantanea; los cambios posteriores se animan.
    // Sin esto el realce entraria deslizandose desde la izquierda al abrir la
    // aplicacion, como si el usuario hubiera cambiado de pestana.
    desplazamiento.value =
      desplazamiento.value === 0 && indiceVisible === 0
        ? destino
        : withTiming(destino, {
            duration: 260,
            easing: Easing.bezier(0.22, 1, 0.36, 1),
          });
  }, [indiceVisible, anchoItem, desplazamiento]);

  const realceStyle = useAnimatedStyle(() => ({
    width: anchoItem,
    transform: [{ translateX: desplazamiento.value }],
  }));

  return (
    <View
      style={[
        styles.wrapper,
        { paddingBottom: Math.max(insets.bottom, Space.md) },
      ]}
      pointerEvents="box-none"
    >
      <View style={styles.pill}>
        <BlurView
          intensity={Platform.OS === "android" ? 70 : 90}
          tint={effectiveMode === "dark" ? "dark" : "light"}
          style={StyleSheet.absoluteFill}
        />
        {/* Velo sobre el desenfoque: sin el, el texto pierde contraste cuando
            pasa una imagen clara por debajo. */}
        <View style={styles.veil} />

        <View
          style={styles.row}
          onLayout={(evento) => setAnchoFila(evento.nativeEvent.layout.width)}
        >
          {anchoItem > 0 && indiceVisible >= 0 ? (
            <Animated.View
              pointerEvents="none"
              style={[styles.realce, realceStyle]}
            />
          ) : null}

          {visibles.map((route) => {
            const { options } = descriptors[route.key];
            const activa = route.key === rutaActiva?.key;
            const etiqueta =
              typeof options.title === "string" ? options.title : route.name;

            const onPress = () => {
              const evento = navigation.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });

              if (!activa && !evento.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                style={styles.item}
                accessibilityRole="button"
                accessibilityState={{ selected: activa }}
                accessibilityLabel={etiqueta}
              >
                <Text
                  numberOfLines={1}
                  style={[styles.label, activa && styles.labelActive]}
                >
                  {etiqueta}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    wrapper: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      paddingHorizontal: Space.lg,
    },
    /** La pastilla flotante. El recorte redondeado contiene al desenfoque. */
    pill: {
      borderRadius: 999,
      overflow: "hidden",
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      // La sombra es lo que separa la barra del contenido; sin ella el
      // cristal se confunde con la pantalla al pasar una zona clara.
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.14,
      shadowRadius: 18,
      elevation: 12,
    },
    veil: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: colors.surface,
      opacity: 0.72,
    },
    row: {
      flexDirection: "row",
      padding: Space.xs + 2,
    },
    /** Realce que se desliza bajo la pestana activa. Sustituye al icono. */
    realce: {
      position: "absolute",
      top: Space.xs + 2,
      bottom: Space.xs + 2,
      left: 0,
      borderRadius: 999,
      backgroundColor: colors.primarySoft,
    },
    item: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: Space.sm + 2,
    },
    label: {
      ...Type.caption,
      color: colors.secondaryText,
      letterSpacing: 0.3,
    },
    labelActive: {
      color: colors.primaryStrong,
      fontWeight: "800",
    },
  });
