import { BlurView } from "expo-blur";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";

import { Space, Type } from "@/constants/theme";
import { useAppColors, useAppTheme } from "@/src/context/theme-context";

/**
 * Barra de pestanas de cristal esmerilado, puramente tipografica.
 *
 * Sustituye a la barra por defecto para poder dibujar el desenfoque debajo y
 * para eliminar los iconos vectoriales: la pestana activa se distingue por
 * peso, color y una linea corta encima, no por un dibujo.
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

  return (
    <View style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, Space.sm) }]}>
      <BlurView
        intensity={Platform.OS === "android" ? 60 : 80}
        tint={effectiveMode === "dark" ? "dark" : "light"}
        style={StyleSheet.absoluteFill}
      />
      {/* Velo sobre el desenfoque: sin el, el texto pierde contraste cuando
          pasa una imagen clara por debajo. */}
      <View style={styles.veil} />

      <View style={styles.row}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];

          // Respeta el mismo mecanismo con el que se ocultan pestanas al
          // invitado: `tabBarItemStyle: { display: "none" }`.
          const itemStyle = options.tabBarItemStyle as
            | { display?: string }
            | undefined;
          if (itemStyle?.display === "none") {
            return null;
          }

          const activa = state.index === index;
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
              <View style={[styles.marker, activa && styles.markerActive]} />
              <Text style={[styles.label, activa && styles.labelActive]}>
                {etiqueta}
              </Text>
            </Pressable>
          );
        })}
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
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
      overflow: "hidden",
    },
    veil: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: colors.surface,
      opacity: 0.55,
    },
    row: {
      flexDirection: "row",
      paddingTop: Space.sm,
    },
    item: {
      flex: 1,
      alignItems: "center",
      paddingVertical: Space.xs,
    },
    /** Linea corta que marca la pestana activa. Sustituye al icono. */
    marker: {
      width: 18,
      height: 2,
      borderRadius: 1,
      backgroundColor: "transparent",
      marginBottom: Space.sm,
    },
    markerActive: {
      backgroundColor: colors.accent,
    },
    label: {
      ...Type.caption,
      color: colors.secondaryText,
      letterSpacing: 0.4,
    },
    labelActive: {
      color: colors.heading,
      fontWeight: "800",
    },
  });
