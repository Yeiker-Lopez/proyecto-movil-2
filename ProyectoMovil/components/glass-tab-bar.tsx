import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import React, { useEffect } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";

import { Fuente, Space, Type } from "@/constants/theme";
import { useAppColors, useAppTheme } from "@/src/context/theme-context";

type NombreIcono = React.ComponentProps<typeof Ionicons>["name"];

/**
 * Alto de la barra sin contar el margen de seguridad inferior.
 *
 * Se exporta porque la barra esta posicionada en absoluto y flota sobre el
 * contenido: una pantalla con algo fijo abajo —el campo del asistente, por
 * ejemplo— necesita saber cuanto espacio dejarle o queda tapado.
 *
 * Suma: relleno superior (10) + icono (23) + hueco (3) + etiqueta (14) +
 * relleno inferior (4).
 */
export const TAB_BAR_HEIGHT = 54;

/**
 * Icono de cada pestana, por nombre de ruta.
 *
 * Cliente y organizador comparten el nombre `index` para pantallas distintas,
 * pero en ambos casos es la portada de su area, asi que el mismo icono sirve.
 */
const ICONOS: Record<string, { activo: NombreIcono; inactivo: NombreIcono }> = {
  index: { activo: "home", inactivo: "home-outline" },
  search: { activo: "search", inactivo: "search-outline" },
  assistant: { activo: "sparkles", inactivo: "sparkles-outline" },
  tickets: { activo: "ticket", inactivo: "ticket-outline" },
  profile: { activo: "person", inactivo: "person-outline" },
  dashboard: { activo: "stats-chart", inactivo: "stats-chart-outline" },
  "create-event": { activo: "add-circle", inactivo: "add-circle-outline" },
  settings: { activo: "settings", inactivo: "settings-outline" },
};

function iconoDe(ruta: string, activa: boolean): NombreIcono {
  const par = ICONOS[ruta];

  if (!par) {
    return activa ? "ellipse" : "ellipse-outline";
  }

  return activa ? par.activo : par.inactivo;
}

interface ItemProps {
  etiqueta: string;
  icono: NombreIcono;
  activa: boolean;
  onPress: () => void;
}

/**
 * Una pestana: icono, etiqueta y, si esta activa, una barra corta encima.
 *
 * Va en un componente aparte porque necesita su propio valor animado, y los
 * hooks no pueden crearse dentro de un `map`.
 */
function TabItem({ etiqueta, icono, activa, onPress }: ItemProps) {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const marca = useSharedValue(activa ? 1 : 0);

  useEffect(() => {
    marca.value = withTiming(activa ? 1 : 0, {
      duration: 200,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    });
  }, [activa, marca]);

  const barraStyle = useAnimatedStyle(() => ({
    opacity: marca.value,
    transform: [{ scaleX: 0.3 + marca.value * 0.7 }],
  }));

  return (
    <Pressable
      onPress={onPress}
      style={styles.item}
      accessibilityRole="button"
      accessibilityState={{ selected: activa }}
      accessibilityLabel={etiqueta}
    >
      {/* La barra se dibuja siempre y se revela con opacidad: montarla solo al
          activarse desplazaria el icono un pixel en cada cambio. */}
      <Animated.View style={[styles.barra, barraStyle]} />

      <Ionicons
        name={icono}
        size={23}
        color={activa ? colors.accent : colors.secondaryText}
      />

      <Text
        numberOfLines={1}
        style={[styles.label, activa && styles.labelActiva]}
      >
        {etiqueta}
      </Text>
    </Pressable>
  );
}

/**
 * Barra de navegacion inferior.
 *
 * Fija al borde, de cristal esmerilado sobre el paisaje de fondo y separada
 * del contenido por una linea de un pixel. La pestana activa se marca por
 * triple via —color coral,
 * icono relleno y una barra corta encima—, de modo que no depende solo del
 * color y sigue siendo distinguible sin percibirlo.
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

  // Respeta el mecanismo con el que se ocultan pestanas al invitado:
  // `tabBarItemStyle: { display: "none" }`.
  const visibles = state.routes.filter((route) => {
    const itemStyle = descriptors[route.key].options.tabBarItemStyle as
      | { display?: string }
      | undefined;

    return itemStyle?.display !== "none";
  });

  const rutaActiva = state.routes[state.index];

  return (
    <View
      style={[
        styles.wrapper,
        { paddingBottom: Math.max(insets.bottom, Space.sm) },
      ]}
    >
      {/* Cristal real: aqui si compensa el desenfoque, porque es un unico
          componente fijo y no una lista de tarjetas. */}
      <BlurView
        intensity={Platform.OS === "android" ? 60 : 40}
        tint={effectiveMode === "dark" ? "dark" : "light"}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.fila}>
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
            <TabItem
              key={route.key}
              etiqueta={etiqueta}
              icono={iconoDe(route.name, activa)}
              activa={activa}
              onPress={onPress}
            />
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
      backgroundColor: colors.surface,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
      overflow: "hidden",
    },
    fila: {
      flexDirection: "row",
      paddingTop: Space.sm + 2,
    },
    item: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 3,
      paddingBottom: Space.xs,
    },
    /** Barra corta sobre la pestana activa. */
    barra: {
      position: "absolute",
      top: -(Space.sm + 2),
      width: 26,
      height: 3,
      borderRadius: 2,
      backgroundColor: colors.accent,
    },
    label: {
      ...Type.caption,
      fontSize: 11,
      fontFamily: Fuente.media,
      fontWeight: "500",
      color: colors.secondaryText,
      letterSpacing: 0,
    },
    labelActiva: {
      color: colors.accent,
      fontFamily: Fuente.negrita,
      fontWeight: "700",
    },
  });
