import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { AssistantBackground } from "@/components/assistant-background";
import { AssistantOrb } from "@/components/assistant-orb";
import { AuthRequiredModal } from "@/components/auth-required-modal";
import { EventCardHorizontal } from "@/components/event-card-horizontal";
import { TAB_BAR_HEIGHT } from "@/components/glass-tab-bar";
import { Fuente, Space, Type } from "@/constants/theme";
import { usePreferences } from "@/src/context/preferences-context";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { getValidationMessage } from "@/src/services/api-client";
import { askAssistant, type AiMessage } from "@/src/services/ai-service";
import type { EventItem } from "@/src/types";

/** Un turno en pantalla: lo que se dijo y, si lo hubo, lo que se encontro. */
interface Turno {
  id: string;
  rol: "usuario" | "asistente";
  texto: string;
  eventos?: EventItem[];
  /** Marca los avisos de error, que se pintan distinto y no van a la API. */
  esError?: boolean;
}

/** Arranques de la portada. Tres: son botones anchos, no una lista larga. */
const SUGERENCIAS = [
  "Este fin de semana",
  "Algo gratis en familia",
  "Conciertos por menos de $20",
];

/**
 * Pantalla del asistente.
 *
 * Tiene dos estados y son deliberadamente distintos:
 *
 *   Portada — mientras no hay conversacion. El orbe grande, la pregunta en
 *             tipografia enorme y tres arranques. Es una pantalla de
 *             bienvenida, no un chat vacio.
 *   Hilo    — en cuanto se pregunta. El orbe se encoge hasta la cabecera y
 *             deja el sitio a la conversacion.
 *
 * El hilo no usa burbujas. Lo que dice el usuario va pequeno, gris y a la
 * derecha, como una nota al margen; la respuesta va grande y en tinta con un
 * filete coral al lado. La respuesta es lo que se ha venido a leer, asi que es
 * lo que pesa.
 */
export function AssistantScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();

  const scroll = useRef<ScrollView>(null);
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [texto, setTexto] = useState("");
  const [pensando, setPensando] = useState(false);
  const [authPromptVisible, setAuthPromptVisible] = useState(false);
  const [tecladoAbierto, setTecladoAbierto] = useState(false);
  const { reducirAnimaciones } = usePreferences();

  // `undefined` desactiva la animacion de entrada sin tocar el arbol.
  const entrada = reducirAnimaciones ? undefined : FadeInDown.duration(220);

  /*
    Mientras el teclado esta abierto, la barra de navegacion queda debajo de el
    y su hueco sobra. Sin esto, `KeyboardAvoidingView` empuja el campo por
    encima del teclado y ademas se le suma la reserva de la barra: el campo
    acababa flotando a casi cien puntos del teclado y tapando las sugerencias.

    En iOS se escucha `Will` y en Android `Did`: son los eventos que existen en
    cada plataforma, y usar el que no toca deja el ajuste a destiempo.
  */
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

  const alFinal = useCallback(() => {
    // Sin el retardo, el desplazamiento ocurre antes de que el turno nuevo
    // tenga altura y se queda a medio camino.
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
  }, []);

  const enviar = async (pregunta: string) => {
    const limpia = pregunta.trim();

    if (!limpia || pensando) {
      return;
    }

    if (!user) {
      // Cada consulta cuesta cuota en la API del modelo, asi que el asistente
      // pide sesion. El invitado sigue pudiendo explorar y buscar.
      setAuthPromptVisible(true);
      return;
    }

    const propio: Turno = {
      id: `u-${Date.now()}`,
      rol: "usuario",
      texto: limpia,
    };

    setTurnos((actuales) => [...actuales, propio]);
    setTexto("");
    setPensando(true);
    Keyboard.dismiss();
    alFinal();

    // Solo los turnos reales viajan a la API: los avisos de error son de la
    // interfaz y reenviarlos ensuciaria el contexto del modelo.
    const historial: AiMessage[] = [...turnos, propio]
      .filter((t) => !t.esError)
      .map((t) => ({ rol: t.rol, texto: t.texto }));

    let respuesta;

    try {
      respuesta = await askAssistant(historial);
    } catch (error) {
      // El mensaje se saca aqui y no dentro del `setTurnos`: el compilador de
      // React no admite que la variable de un `catch` la capture un cierre, y
      // se saltaba la pantalla entera dejandola sin memorizar.
      const aviso = getValidationMessage(
        error,
        "No pude responder ahora mismo. Inténtalo de nuevo.",
      );

      setTurnos((actuales) => [
        ...actuales,
        {
          id: `e-${Date.now()}`,
          rol: "asistente",
          texto: aviso,
          esError: true,
        },
      ]);
      setPensando(false);
      alFinal();
      return;
    }

    setTurnos((actuales) => [
      ...actuales,
      {
        id: `a-${Date.now()}`,
        rol: "asistente",
        texto: respuesta.texto,
        eventos: respuesta.eventos,
      },
    ]);
    setPensando(false);
    alFinal();
  };

  const abrirEvento = (evento: EventItem) => {
    router.push({ pathname: "/event-detail", params: { id: evento.id } });
  };

  const vacio = turnos.length === 0;
  const puedeEnviar = Boolean(texto.trim()) && !pensando;

  return (
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      {/* Tapa la fotografia de Manta: el asistente no muestra catalogo y su
          fondo avisa de que aqui se hace otra cosa. */}
      <AssistantBackground />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        {vacio ? (
          /* ─── Portada ─────────────────────────────────────────────── */
          <ScrollView
            contentContainerStyle={[
              styles.portada,
              { paddingTop: insets.top + Space.lg },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <AssistantOrb size={118} />

            <Text style={styles.portadaTitulo}>
              ¿Qué te apetece{"\n"}hacer hoy?
            </Text>

            {SUGERENCIAS.map((sugerencia) => (
              <Pressable
                key={sugerencia}
                onPress={() => enviar(sugerencia)}
                style={({ pressed }) => [
                  styles.sugerencia,
                  pressed && styles.sugerenciaPulsada,
                ]}
                accessibilityRole="button"
              >
                <Text style={styles.sugerenciaTexto}>{sugerencia}</Text>
                <Ionicons
                  name="arrow-forward"
                  size={16}
                  color={colors.secondaryText}
                />
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          /* ─── Hilo ────────────────────────────────────────────────── */
          <>
            <View
              style={[styles.cabecera, { paddingTop: insets.top + Space.sm }]}
            >
              <View style={styles.identidad}>
                {/* El mismo orbe de la portada, encogido. Late mas deprisa
                    mientras busca: es el aviso de que esta trabajando. */}
                <AssistantOrb size={30} pensando={pensando} />
                <Text style={styles.tituloMini}>Asistente</Text>
              </View>

              <Pressable
                onPress={() => setTurnos([])}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Empezar una conversación nueva"
              >
                <Text style={styles.nueva}>Nueva</Text>
              </Pressable>
            </View>

            <ScrollView
              ref={scroll}
              contentContainerStyle={styles.hilo}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              keyboardDismissMode="on-drag"
            >
              {turnos.map((turno) =>
                turno.rol === "usuario" ? (
                  <Animated.View key={turno.id} entering={entrada}>
                    <Text style={styles.dicho}>{turno.texto}</Text>
                  </Animated.View>
                ) : (
                  <Animated.View
                    key={turno.id}
                    entering={entrada}
                    style={styles.bloqueRespuesta}
                  >
                    <View
                      style={[styles.cita, turno.esError && styles.citaError]}
                    >
                      <Text
                        style={turno.esError ? styles.aviso : styles.respuesta}
                      >
                        {turno.texto}
                      </Text>
                    </View>

                    {/* Los eventos van a todo el ancho, fuera del filete: son
                        el resultado util, no una nota al margen. */}
                    {turno.eventos && turno.eventos.length > 0 ? (
                      <View style={styles.resultados}>
                        {turno.eventos.map((evento) => (
                          <EventCardHorizontal
                            key={evento.id}
                            event={evento}
                            saved={false}
                            onPress={() => abrirEvento(evento)}
                            onToggleSave={() => abrirEvento(evento)}
                          />
                        ))}
                      </View>
                    ) : null}
                  </Animated.View>
                ),
              )}

              {pensando ? (
                <View style={[styles.cita, styles.citaPensando]}>
                  <ActivityIndicator size="small" color={colors.accent} />
                  <Text style={styles.pensandoTexto}>Buscando eventos…</Text>
                </View>
              ) : null}
            </ScrollView>
          </>
        )}

        {/*
          El hueco inferior se calcula con la altura real de la barra de
          navegacion mas el margen del dispositivo. Antes era un numero fijo y
          el campo quedaba medio tapado.

          Con el teclado abierto la barra de navegacion no se ve, asi que su
          hueco desaparece y el campo se apoya directamente sobre el teclado.
        */}
        <View
          style={[
            styles.barraWrapper,
            {
              paddingBottom: tecladoAbierto
                ? Space.sm
                : insets.bottom + TAB_BAR_HEIGHT + Space.sm,
            },
          ]}
        >
          <View style={styles.barra}>
            <TextInput
              value={texto}
              onChangeText={setTexto}
              placeholder="Pregunta lo que quieras…"
              placeholderTextColor={colors.secondaryText}
              style={styles.entrada}
              multiline
              maxLength={2000}
              returnKeyType="send"
              onSubmitEditing={() => enviar(texto)}
              blurOnSubmit={false}
            />

            <Pressable
              onPress={() => enviar(texto)}
              disabled={!puedeEnviar}
              style={[styles.enviar, !puedeEnviar && styles.enviarInactivo]}
              accessibilityRole="button"
              accessibilityLabel="Enviar mensaje"
            >
              <Ionicons name="arrow-up" size={19} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <AuthRequiredModal
        visible={authPromptVisible}
        onClose={() => setAuthPromptVisible(false)}
        action="Para hablar con el asistente"
      />
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: "transparent" },
    flex: { flex: 1 },

    /* ── Portada ──────────────────────────────────────────────────── */
    portada: {
      flexGrow: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: Space.lg + 2,
      paddingBottom: Space.lg,
    },
    portadaTitulo: {
      fontSize: 33,
      lineHeight: 38,
      fontWeight: "800",
      fontFamily: Fuente.extra,
      letterSpacing: -1.1,
      color: colors.heading,
      textAlign: "center",
      marginTop: Space.lg + 6,
      marginBottom: Space.lg + 2,
    },
    sugerencia: {
      width: "100%",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: Space.sm,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 17,
      paddingHorizontal: Space.md,
      paddingVertical: Space.md - 1,
      marginBottom: Space.sm + 1,
    },
    sugerenciaPulsada: { backgroundColor: colors.surfaceAlt },
    sugerenciaTexto: {
      ...Type.body,
      fontFamily: Fuente.media,
      color: colors.text,
      flex: 1,
    },

    /* ── Cabecera del hilo ────────────────────────────────────────── */
    cabecera: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: Space.lg,
      paddingBottom: Space.md,
    },
    identidad: {
      flexDirection: "row",
      alignItems: "center",
      gap: Space.sm + 3,
    },
    tituloMini: {
      fontSize: 19,
      lineHeight: 24,
      fontWeight: "800",
      fontFamily: Fuente.extra,
      letterSpacing: -0.4,
      color: colors.heading,
    },
    nueva: {
      ...Type.caption,
      fontSize: 13,
      fontFamily: Fuente.negrita,
      color: colors.primaryStrong,
    },

    /* ── Hilo ─────────────────────────────────────────────────────── */
    hilo: { paddingHorizontal: Space.lg, paddingBottom: Space.lg },

    /** Lo que dice el usuario: nota al margen, no mensaje. */
    dicho: {
      ...Type.body,
      fontSize: 14,
      fontFamily: Fuente.semi,
      color: colors.secondaryText,
      textAlign: "right",
      paddingLeft: 64,
      marginBottom: Space.md + 2,
    },

    bloqueRespuesta: { marginBottom: Space.lg },
    cita: {
      borderLeftWidth: 3,
      borderLeftColor: colors.accent,
      paddingLeft: Space.md,
    },
    citaError: { borderLeftColor: colors.danger },
    citaPensando: {
      flexDirection: "row",
      alignItems: "center",
      gap: Space.sm + 2,
      paddingVertical: Space.xs,
    },
    /** La respuesta pesa: es lo que se ha venido a leer. */
    respuesta: {
      fontSize: 19,
      lineHeight: 27,
      fontWeight: "500",
      fontFamily: Fuente.media,
      letterSpacing: -0.3,
      color: colors.heading,
    },
    /** Los avisos de error no son respuestas, y no se les da ese cuerpo. */
    aviso: {
      ...Type.body,
      fontSize: 15,
      color: colors.text,
    },
    pensandoTexto: { ...Type.caption, color: colors.secondaryText },

    resultados: { width: "100%", marginTop: Space.md, gap: Space.sm },

    /* ── Campo de escritura ───────────────────────────────────────── */
    barraWrapper: {
      paddingHorizontal: Space.lg,
      paddingTop: Space.sm,
    },
    barra: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: Space.sm,
      backgroundColor: colors.surface,
      borderRadius: 26,
      borderWidth: 1,
      borderColor: colors.border,
      paddingLeft: Space.md + 2,
      paddingRight: Space.xs + 2,
      paddingVertical: Space.xs + 2,
    },
    entrada: {
      flex: 1,
      ...Type.body,
      fontFamily: Fuente.media,
      color: colors.text,
      paddingVertical: Space.sm + 2,
      maxHeight: 120,
    },
    enviar: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.accent,
    },
    /**
     * Inactivo con color propio, no con opacidad.
     *
     * Bajar la opacidad del coral sobre fondo claro daba un rosa palido que
     * parecia un error de pintado, no un boton en espera.
     */
    enviarInactivo: { backgroundColor: colors.borderStrong },
  });
