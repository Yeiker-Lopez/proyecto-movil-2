import { Ionicons } from "@expo/vector-icons";
import { type Href, useRouter, usePathname } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { FadeIn, FadeInDown, runOnJS } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AssistantOrb } from "@/components/assistant-orb";
import { TAB_BAR_HEIGHT } from "@/components/glass-tab-bar";
import { Fuente, Space, Type } from "@/constants/theme";
import { useAuth } from "@/src/context/auth-context";
import { usePreferences } from "@/src/context/preferences-context";
import { useAppColors } from "@/src/context/theme-context";
import { useDraggableBubble } from "@/src/hooks/useDraggableBubble";

const LADO = 56;
const MARGEN = 14;

/**
 * Donde se deja ver.
 *
 * Es una lista blanca y no una lista negra a proposito: una pantalla nueva
 * aparece **sin** burbuja hasta que alguien decida que ahi cabe. Al reves, una
 * pantalla nueva con un boton fijo abajo se lo encontraria tapado.
 *
 * Quedan fuera, y por este orden de motivos:
 *   · `/event-detail` y `/buy-ticket` tienen barra fija con el boton de
 *     compra. Tapar el boton que da dinero no es una opcion.
 *   · `/assistant` es el destino de la primera accion del menu.
 *   · Formularios, ajustes y todo el area de organizador y administracion.
 */
const RUTAS_CON_BURBUJA = new Set([
  "/",
  "/search",
  "/tickets",
  "/profile",
  "/favorites",
  "/notifications",
  "/purchase-history",
]);

type NombreIcono = React.ComponentProps<typeof Ionicons>["name"];

interface Accion {
  etiqueta: string;
  icono: NombreIcono;
  ruta: Href;
}

/**
 * Acciones del menu.
 *
 * Ninguna repite lo que ya hace la barra de navegacion. «Preguntar» esta
 * porque es el sentido de la burbuja; las otras dos viven hoy enterradas
 * dentro de Perfil y no tienen ningun acceso directo.
 */
const ACCIONES: Accion[] = [
  {
    etiqueta: "Preguntar al asistente",
    icono: "sparkles",
    ruta: "/(tabs)/assistant",
  },
  { etiqueta: "Mis favoritos", icono: "heart", ruta: "/favorites" },
  {
    etiqueta: "Notificaciones",
    icono: "notifications",
    ruta: "/notifications",
  },
];

/** Solo para quien la API deja publicar; a un cliente le daria 403. */
const ACCION_ORGANIZADOR: Accion = {
  etiqueta: "Escanear entradas",
  icono: "qr-code",
  ruta: "/organizer/scan-qr",
};

/**
 * Burbuja flotante con la marca.
 *
 * Se arrastra, se imanta al borde mas cercano y recuerda donde se quedo. Al
 * tocarla despliega un menu de accesos que no estan en la barra de abajo.
 *
 * Va montada una sola vez en el layout raiz. Montarla por pantalla la haria
 * reaparecer desde su posicion inicial en cada transicion.
 */
export function FloatingBubble() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { user } = useAuth();
  const {
    burbujaActiva,
    posicionBurbuja: posicion,
    actualizar,
    cargado,
  } = usePreferences();

  const [abierta, setAbierta] = useState(false);
  const [tecladoAbierto, setTecladoAbierto] = useState(false);

  // Limites del area por la que puede moverse.
  const minX = MARGEN;
  const maxX = Math.max(MARGEN, width - LADO - MARGEN);
  const minY = insets.top + Space.xl;
  const maxY = Math.max(
    minY,
    height - insets.bottom - TAB_BAR_HEIGHT - LADO - Space.lg,
  );

  useEffect(() => {
    const abre = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      () => setTecladoAbierto(true),
    );
    const cierra = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide",
      () => setTecladoAbierto(false),
    );

    return () => {
      abre.remove();
      cierra.remove();
    };
  }, []);

  // Al cambiar de pantalla el menu se cierra: dejarlo abierto sobre otra
  // pantalla seria un menu huerfano.
  useEffect(() => {
    setAbierta(false);
  }, [pathname]);

  const { arrastre, estilo } = useDraggableBubble(
    posicion,
    { minX, maxX, minY, maxY, ancho: width, lado: LADO },
    (posicionBurbuja) => actualizar({ posicionBurbuja }),
  );

  const toque = Gesture.Tap()
    .maxDistance(10)
    .onEnd(() => {
      runOnJS(setAbierta)(true);
    });

  const gestos = Gesture.Race(arrastre, toque);

  /*
    El menu se coloca a partir de la posicion **guardada**, no de `y.value`.
    Leer una variable compartida durante el render esta prohibido en
    Reanimated: el valor que se lee no es el de la interfaz. La posicion
    guardada se actualiza al soltar la burbuja, que es justo cuando el menu
    puede abrirse.
  */
  const burbujaY = minY + (maxY - minY) * posicion.y;
  const aLaDerecha = posicion.x > 0.5;

  const acciones = user?.canPublish
    ? [...ACCIONES, ACCION_ORGANIZADOR]
    : ACCIONES;

  const visible =
    cargado &&
    burbujaActiva &&
    Boolean(user) &&
    !tecladoAbierto &&
    RUTAS_CON_BURBUJA.has(pathname);

  if (!visible) {
    return null;
  }

  const irA = (ruta: Href) => {
    setAbierta(false);
    router.push(ruta);
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {abierta ? (
        <>
          {/* Toda la pantalla cierra el menu. Sin esto solo se puede salir
              acertando en la burbuja otra vez. */}
          <Animated.View
            entering={FadeIn.duration(140)}
            style={StyleSheet.absoluteFill}
          >
            <Pressable
              style={[styles.velo, StyleSheet.absoluteFillObject]}
              onPress={() => setAbierta(false)}
              accessibilityRole="button"
              accessibilityLabel="Cerrar el menú"
            />
          </Animated.View>

          <View
            style={[
              styles.menu,
              aLaDerecha ? { right: width - maxX - LADO } : { left: minX },
              { bottom: height - burbujaY + Space.sm },
              aLaDerecha ? styles.menuDerecha : styles.menuIzquierda,
            ]}
          >
            {acciones.map((accion, indice) => (
              <Animated.View
                key={accion.etiqueta}
                entering={FadeInDown.delay(indice * 45).duration(200)}
              >
                <Pressable
                  onPress={() => irA(accion.ruta)}
                  style={[
                    styles.accion,
                    aLaDerecha ? styles.accionDerecha : styles.accionIzquierda,
                  ]}
                  accessibilityRole="button"
                >
                  {!aLaDerecha ? (
                    <View style={styles.disco}>
                      <Ionicons
                        name={accion.icono}
                        size={19}
                        color={colors.primaryStrong}
                      />
                    </View>
                  ) : null}

                  <Text style={styles.etiqueta}>{accion.etiqueta}</Text>

                  {aLaDerecha ? (
                    <View style={styles.disco}>
                      <Ionicons
                        name={accion.icono}
                        size={19}
                        color={colors.primaryStrong}
                      />
                    </View>
                  ) : null}
                </Pressable>
              </Animated.View>
            ))}
          </View>
        </>
      ) : null}

      <GestureDetector gesture={gestos}>
        <Animated.View
          style={[styles.burbuja, estilo]}
          accessibilityRole="button"
          accessibilityLabel="Accesos rápidos de Evenfonic"
        >
          <AssistantOrb size={LADO} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    burbuja: {
      position: "absolute",
      top: 0,
      left: 0,
      width: LADO,
      height: LADO,
      borderRadius: LADO / 2,
    },
    velo: { backgroundColor: colors.overlay },

    menu: { position: "absolute", gap: Space.sm + 1 },
    menuDerecha: { alignItems: "flex-end" },
    menuIzquierda: { alignItems: "flex-start" },

    accion: {
      flexDirection: "row",
      alignItems: "center",
      gap: Space.sm + 2,
      backgroundColor: colors.background,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: Space.xs + 3,
      shadowColor: "#0A1E32",
      shadowOpacity: 0.2,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
      elevation: 8,
    },
    accionDerecha: { paddingLeft: Space.md, paddingRight: Space.xs + 3 },
    accionIzquierda: { paddingRight: Space.md, paddingLeft: Space.xs + 3 },

    disco: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.primarySoft,
    },
    etiqueta: {
      ...Type.caption,
      fontSize: 13.5,
      fontFamily: Fuente.negrita,
      color: colors.heading,
    },
  });
