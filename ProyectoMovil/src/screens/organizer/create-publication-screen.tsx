import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { StackBackHeader } from "@/components/stack-back-header";
import { Fuente, Space, Type } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";
import { useToast } from "@/src/context/toast-context";
import { getValidationMessage } from "@/src/services/api-client";
import {
  createPublication,
  getLinkableEvents,
  uploadPublicationPhoto,
  type LinkableEvent,
} from "@/src/services/publications-service";
import { formatShortDate } from "@/src/utils/event-helpers";

/** Lo mismo que acepta la API. Se limita aqui para no subir de mas y fallar. */
const MAX_FOTOS = 10;

/**
 * Publicar en el muro.
 *
 * Una publicacion es lo contrario de un evento: no tiene aforo, ni precio, ni
 * hora. Son fotos y una frase. Por eso este formulario cabe en una pantalla y
 * el de crear un evento no.
 *
 * Las fotos se suben **antes** de crear la publicacion, una a una y segun se
 * eligen. Asi se ve al momento cual entro y cual fallo, se puede quitar una
 * del montaje sin haber creado nada, y al pulsar «Publicar» ya no queda nada
 * pesado por hacer.
 */
export function CreatePublicationScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const router = useRouter();
  const { showToast } = useToast();

  const [fotos, setFotos] = useState<string[]>([]);
  const [subiendo, setSubiendo] = useState(false);
  const [texto, setTexto] = useState("");
  const [eventos, setEventos] = useState<LinkableEvent[]>([]);
  const [eventoId, setEventoId] = useState<string | null>(null);
  const [publicando, setPublicando] = useState(false);

  useEffect(() => {
    let vigente = true;

    // Si falla, la pantalla sigue sirviendo: enlazar un evento es opcional.
    getLinkableEvents()
      .then((lista) => {
        if (vigente) {
          setEventos(lista);
        }
      })
      .catch(() => undefined);

    return () => {
      vigente = false;
    };
  }, []);

  const anadirFotos = async () => {
    if (fotos.length >= MAX_FOTOS || subiendo) {
      return;
    }

    const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permiso.granted) {
      showToast("Necesitamos permiso para abrir tu galería.", "error");
      return;
    }

    const resultado = await ImagePicker.launchImageLibraryAsync({
      quality: 0.8,
      allowsMultipleSelection: true,
      selectionLimit: MAX_FOTOS - fotos.length,
    });

    if (resultado.canceled) {
      return;
    }

    setSubiendo(true);

    for (const elegida of resultado.assets) {
      try {
        const url = await uploadPublicationPhoto(elegida.uri);
        setFotos((previas) => [...previas, url]);
      } catch (caught) {
        showToast(
          getValidationMessage(caught, "No pudimos subir una de las fotos."),
          "error",
        );
      }
    }

    setSubiendo(false);
  };

  const quitarFoto = (url: string) => {
    setFotos((previas) => previas.filter((foto) => foto !== url));
  };

  const publicar = async () => {
    if (fotos.length === 0 || publicando) {
      return;
    }

    setPublicando(true);

    // El `||` va fuera del `try`: dentro, el compilador de React deja de
    // memoizar el archivo entero.
    const limpio = texto.trim() || null;

    try {
      const publicacion = await createPublication({
        fotos,
        texto: limpio,
        eventoId,
      });

      showToast("Publicado.", "success");

      // Se sustituye en vez de apilar: volver desde la publicacion recien
      // creada tiene que llevar al muro, no al formulario que la creo.
      router.replace({
        pathname: "/publication",
        params: { id: publicacion.id },
      });
    } catch (caught) {
      showToast(
        getValidationMessage(caught, "No pudimos publicar."),
        "error",
      );
      setPublicando(false);
    }
  };

  const listo = fotos.length > 0 && !subiendo && !publicando;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
        >
          <StackBackHeader title="Nueva publicación" />

          <Text style={styles.rotulo}>
            FOTOS · {fotos.length}/{MAX_FOTOS}
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carrete}
          >
            {fotos.map((url) => (
              <View key={url} style={styles.miniatura}>
                <Image source={{ uri: url }} style={styles.miniaturaFoto} />
                <Pressable
                  onPress={() => quitarFoto(url)}
                  hitSlop={8}
                  style={styles.quitar}
                  accessibilityRole="button"
                  accessibilityLabel="Quitar esta foto"
                >
                  <Ionicons name="close" size={14} color="#FFFFFF" />
                </Pressable>
              </View>
            ))}

            {fotos.length < MAX_FOTOS ? (
              <Pressable
                onPress={anadirFotos}
                disabled={subiendo}
                style={styles.anadir}
                accessibilityRole="button"
                accessibilityLabel="Añadir fotos"
              >
                {subiendo ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <>
                    <Ionicons name="add" size={24} color={colors.primary} />
                    <Text style={styles.anadirTexto}>Añadir</Text>
                  </>
                )}
              </Pressable>
            ) : null}
          </ScrollView>

          <Text style={styles.rotulo}>TEXTO</Text>
          <TextInput
            value={texto}
            onChangeText={setTexto}
            placeholder="Cuenta qué se ve en las fotos..."
            placeholderTextColor={colors.secondaryText}
            style={styles.entrada}
            multiline
            maxLength={2000}
          />

          <Text style={styles.rotulo}>EVENTO RELACIONADO</Text>
          <Text style={styles.ayuda}>
            Opcional. Si eliges uno que todavía no ha pasado, quien vea la
            publicación podrá comprar la entrada desde ahí mismo.
          </Text>

          {eventos.length === 0 ? (
            <Text style={styles.ayuda}>Todavía no tienes eventos creados.</Text>
          ) : (
            <View style={styles.lista}>
              {eventos.map((evento) => {
                const elegido = eventoId === evento.id;

                return (
                  <Pressable
                    key={evento.id}
                    // Volver a tocar el elegido lo desmarca: sin eso, marcar
                    // un evento por error no tendria vuelta atras.
                    onPress={() => setEventoId(elegido ? null : evento.id)}
                    style={[styles.opcion, elegido && styles.opcionElegida]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: elegido }}
                  >
                    {evento.imagen ? (
                      <Image
                        source={{ uri: evento.imagen }}
                        style={styles.opcionCartel}
                      />
                    ) : (
                      <View
                        style={[styles.opcionCartel, styles.opcionSinFoto]}
                      />
                    )}

                    <View style={styles.flex}>
                      <Text style={styles.opcionTitulo} numberOfLines={1}>
                        {evento.titulo}
                      </Text>
                      <Text style={styles.opcionDato}>
                        {evento.fecha ? formatShortDate(evento.fecha) : ""}
                        {evento.proximo ? "  ·  Próximo" : "  ·  Ya pasó"}
                      </Text>
                    </View>

                    {elegido ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color={colors.primary}
                      />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          )}
        </ScrollView>

        <View style={styles.pie}>
          <Pressable
            onPress={publicar}
            disabled={!listo}
            style={[styles.publicar, !listo && styles.publicarApagado]}
            accessibilityRole="button"
          >
            {publicando ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.publicarTexto}>
                {fotos.length === 0 ? "Añade al menos una foto" : "Publicar"}
              </Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: "transparent" },
    flex: { flex: 1 },
    scroll: { paddingHorizontal: Space.lg, paddingBottom: Space.xl },

    rotulo: {
      ...Type.overline,
      color: colors.secondaryText,
      marginTop: Space.lg,
      marginBottom: Space.sm,
    },
    ayuda: {
      ...Type.caption,
      color: colors.secondaryText,
      marginBottom: Space.sm,
    },

    carrete: { gap: Space.sm + 2, paddingRight: Space.sm },
    miniatura: { width: 92, height: 115 },
    miniaturaFoto: {
      width: 92,
      height: 115,
      borderRadius: 14,
      backgroundColor: colors.border,
    },
    quitar: {
      position: "absolute",
      top: 5,
      right: 5,
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(6,12,20,0.62)",
    },
    anadir: {
      width: 92,
      height: 115,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
      borderWidth: 1.5,
      borderStyle: "dashed",
      borderColor: colors.borderStrong,
      backgroundColor: colors.surfaceAlt,
    },
    anadirTexto: {
      ...Type.caption,
      fontSize: 11.5,
      fontFamily: Fuente.negrita,
      color: colors.primary,
    },

    entrada: {
      minHeight: 96,
      borderRadius: 16,
      padding: Space.md - 2,
      textAlignVertical: "top",
      backgroundColor: colors.inputBackground,
      borderWidth: 1,
      borderColor: colors.border,
      ...Type.body,
      color: colors.text,
    },

    lista: { gap: Space.sm },
    opcion: {
      flexDirection: "row",
      alignItems: "center",
      gap: Space.sm + 4,
      padding: Space.sm,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    opcionElegida: {
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    opcionCartel: { width: 42, height: 52, borderRadius: 10 },
    opcionSinFoto: { backgroundColor: colors.border },
    opcionTitulo: {
      ...Type.bodyStrong,
      fontSize: 14.5,
      fontFamily: Fuente.negrita,
      color: colors.heading,
    },
    opcionDato: {
      ...Type.caption,
      color: colors.secondaryText,
      marginTop: 2,
    },

    pie: {
      paddingHorizontal: Space.lg,
      paddingTop: Space.sm,
      paddingBottom: Space.md,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      backgroundColor: colors.background,
    },
    publicar: {
      height: 52,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.primaryStrong,
    },
    publicarApagado: { opacity: 0.45 },
    publicarTexto: {
      ...Type.bodyStrong,
      fontFamily: Fuente.negrita,
      color: colors.onPrimaryStrong,
    },
  });
