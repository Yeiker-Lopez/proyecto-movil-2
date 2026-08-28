import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { type Href, useRouter } from "expo-router";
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
 * Alto real de la pildora, en puntos.
 *
 * Lo usan las pantallas para reservar hueco debajo de su contenido y la
 * burbuja para no meterse debajo.
 */
export const TAB_BAR_HEIGHT = 64;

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
      // La pestana se apaga mientras el dedo esta encima. Sin esa senal, un
      // toque que tarda en navegar se siente como un toque perdido.
      style={({ pressed }) => [styles.item, pressed && styles.itemPulsado]}
      accessibilityRole="tab"
      accessibilityState={{ selected: activa }}
      accessibilityLabel={etiqueta}
    >
      {/* La barra se dibuja siempre y se revela con opacidad: montarla solo al
          activarse desplazaria el icono un pixel en cada cambio. */}
      <Animated.View style={[styles.barra, barraStyle]} pointerEvents="none" />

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

interface Props extends BottomTabBarProps {
  /**
   * A donde lleva cada pestana, por nombre de ruta.
   *
   * Lo pone el layout que monta la barra, y es a proposito: son las **mismas
   * direcciones** que usa cualquier `router.push` del resto de la aplicacion.
   * Derivarlas aqui a partir del estado del navegador era justo el paso que
   * fallaba, y ademas obligaba a esta barra a saber si esta en el area de
   * cliente o en la de organizador. Ahora no sabe nada: se lo dicen.
   */
  rutas: Record<string, Href>;
}

/**
 * Barra de navegacion inferior.
 *
 * Pildora flotante de cristal esmerilado. La pestana activa se marca por
 * triple via —color coral, icono relleno y una barra corta encima—, de modo
 * que no depende solo del color.
 *
 * ## Como navega, y por que asi
 *
 * Con `router.navigate(destino)`, que es el mismo camino que recorre cualquier
 * otro enlace de la aplicacion.
 *
 * Antes usaba lo que usa la barra original de React Navigation:
 * `navigation.emit("tabPress")` seguido de un `navigation.dispatch` con
 * `CommonActions.navigate`. Sobre el papel es correcto —Expo Router mantiene
 * el enrutador de pestanas original salvo por el `target`— pero en esta
 * aplicacion no movia nada, y un despacho que el enrutador descarta no avisa:
 * no hay error, no hay excepcion, no pasa nada. Cinco intentos se fueron en
 * afinar esa via.
 *
 * `router.navigate` no es un rodeo: es la via que Expo Router documenta y la
 * unica que en este proyecto esta probada pantalla a pantalla. Una barra de
 * pestanas no es mas que cinco enlaces.
 */
export function GlassTabBar({ state, descriptors, rutas }: Props) {
  const colors = useAppColors();
  const { effectiveMode } = useAppTheme();
  const insets = useSafeAreaInsets();
  const styles = getStyles(colors);
  const router = useRouter();

  // Respeta el mecanismo con el que se ocultan pestanas al invitado:
  // `tabBarItemStyle: { display: "none" }`.
  const visibles = state.routes.filter((route) => {
    const itemStyle = descriptors[route.key].options.tabBarItemStyle as
      | { display?: string }
      | undefined;

    return itemStyle?.display !== "none";
  });

  const rutaActiva = state.routes[state.index];

  const separacion = Math.max(insets.bottom, Space.md);


  return (
    /*
      La barra ocupa sitio de verdad en el layout: **no** va posicionada en
      absoluto. Cuando lo estaba, React Navigation medía cero de alto para
      ella y la pildora quedaba pintada fuera de los limites de su contenedor.

      El contenedor es transparente y solo reserva el hueco; la pildora flota
      dentro con sus margenes y su sombra, asi que se ve igual.
    */
    <View style={[styles.zona, { paddingBottom: separacion }]}>
      <View style={styles.wrapper}>
        {/*
          El cristal es decoracion y **no puede recibir toques**.

          Va en su propia capa recortada porque la pildora no puede llevar
          `overflow: "hidden"` sin recortar tambien su sombra; y lleva
          `pointerEvents="none"` porque es una capa que cubre la pildora
          entera: si el sistema decide entregarle un toque a ella, se lo come y
          la pestana de debajo no se entera.
        */}
        <View style={styles.recorte} pointerEvents="none">
          <BlurView
            intensity={Platform.OS === "android" ? 60 : 40}
            tint={effectiveMode === "dark" ? "dark" : "light"}
            style={StyleSheet.absoluteFill}
          />
        </View>

        <View style={styles.fila}>
          {visibles.map((route) => {
            const { options } = descriptors[route.key];
            const activa = route.key === rutaActiva?.key;
            const etiqueta =
              typeof options.title === "string" ? options.title : route.name;
            const destino = rutas[route.name];

            return (
              <TabItem
                key={route.key}
                etiqueta={etiqueta}
                icono={iconoDe(route.name, activa)}
                activa={activa}
                onPress={() => {
                  // Ya estamos ahi, o el layout no declaro esta pestana.
                  if (activa || !destino) {
                    return;
                  }

                  router.navigate(destino);
                }}
              />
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
    /** Franja transparente que reserva el hueco. Ver la nota del render. */
    zona: {
      backgroundColor: "transparent",
      justifyContent: "flex-start",
    },
    wrapper: {
      marginHorizontal: Space.md,
      height: TAB_BAR_HEIGHT,
      borderRadius: 28,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      shadowColor: "#07131F",
      shadowOpacity: 0.22,
      shadowRadius: 22,
      shadowOffset: { width: 0, height: 10 },
      elevation: 14,
    },
    recorte: {
      ...StyleSheet.absoluteFillObject,
      borderRadius: 28,
      overflow: "hidden",
    },
    fila: {
      flex: 1,
      flexDirection: "row",
      /*
        `stretch` y no `center`.

        Con `center` cada pestana medía solo lo que mide su contenido —icono,
        hueco y etiqueta: unos 41 puntos— dentro de una pildora de 64. Los once
        de arriba y los once de abajo eran pildora muerta: se ven como parte
        del boton y no responden. Con `stretch` la pestana llega de borde a
        borde y todo lo que parece pulsable lo es.
      */
      alignItems: "stretch",
      paddingHorizontal: Space.xs,
    },
    item: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 3,
    },
    itemPulsado: { opacity: 0.45 },
    /** Barra corta sobre la pestana activa, dentro de la pildora. */
    barra: {
      position: "absolute",
      top: Space.sm,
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
