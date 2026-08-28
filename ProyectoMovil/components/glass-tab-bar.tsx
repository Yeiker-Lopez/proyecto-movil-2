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
import { CommonActions } from "@react-navigation/native";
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
/**
 * Alto real de la pildora, en puntos.
 *
 * Lo usan las pantallas para reservar hueco debajo de su contenido y la
 * burbuja para no meterse debajo. Subio de 54 a 64 al despegarla del borde:
 * la pildora tiene ahora su propio relleno arriba y abajo.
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
      { display?: string } | undefined;

    return itemStyle?.display !== "none";
  });

  const rutaActiva = state.routes[state.index];

  const separacion = Math.max(insets.bottom, Space.md);

  return (
    /*
      La barra ocupa sitio de verdad en el layout: **no** va posicionada en
      absoluto.

      Cuando lo estaba, React Navigation medía cero de alto para ella y la
      pildora quedaba pintada fuera de los limites de su contenedor. Se veia
      perfecta y no respondia a ningun toque, que es lo que estaba pasando.

      El contenedor es transparente y solo reserva el hueco; la pildora flota
      dentro de el con sus margenes y su sombra, asi que se ve igual. La unica
      diferencia es que el contenido ya no pasa por debajo, cosa que ademas
      evita que la barra tape nada.
    */
    <View style={[styles.zona, { paddingBottom: separacion }]}>
      <View style={styles.wrapper}>
        {/* El desenfoque va en su propia capa recortada: la pildora no puede
            llevar `overflow: "hidden"` o se recortaria tambien su sombra. */}
        <View style={styles.recorte}>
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

            const onPress = () => {
              const evento = navigation.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });

              if (activa || evento.defaultPrevented) {
                return;
              }

              /*
                Se despacha con `target: state.key` a proposito, y no con
                `navigation.navigate(nombre)`.

                Expo Router sustituye el enrutador de pestanas por uno propio
                que empieza asi:

                    if (action.target && action.target !== state.key)
                      return null;

                Una accion sin el `target` de **este** navegador se descarta en
                silencio: ni error, ni aviso, ni navegacion. La barra respondia
                al dedo y no pasaba nada. Es exactamente lo que hace la barra
                original de React Navigation.
              */
              navigation.dispatch({
                ...CommonActions.navigate({ name: route.name, merge: true }),
                target: state.key,
              });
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
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    /**
     * Pildora flotante.
     *
     * `overflow: "hidden"` recorta el desenfoque a la forma redondeada; sin
     * el, el cristal sale cuadrado por debajo de las esquinas. Y la sombra va
     * en un contenedor aparte —`sombra`— porque en iOS una vista con
     * `overflow: "hidden"` recorta tambien su propia sombra.
     */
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
        hueco y etiqueta: unos 41 puntos— y quedaba flotando en el centro de
        una pildora de 64. Los once puntos de arriba y los once de abajo eran
        pildora muerta: se ven como parte del boton y no responden. Con
        `stretch` la pestana llega de borde a borde y todo lo que parece
        pulsable lo es.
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
    /** Barra corta sobre la pestana activa. */
    barra: {
      position: "absolute",
      // Dentro de la pildora: al estirar las pestanas, un valor negativo la
      // sacaria por encima del cristal.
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
