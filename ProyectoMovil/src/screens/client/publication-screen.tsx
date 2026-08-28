import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AuthRequiredModal } from "@/components/auth-required-modal";
import { Avatar } from "@/components/avatar";
import { LoadingState } from "@/components/loading-state";
import { NetworkErrorState } from "@/components/network-error-state";
import { StackBackHeader } from "@/components/stack-back-header";
import { Fuente, Space, Type } from "@/constants/theme";
import { useAuth } from "@/src/context/auth-context";
import { useAppColors } from "@/src/context/theme-context";
import { useToast } from "@/src/context/toast-context";
import { getValidationMessage } from "@/src/services/api-client";
import {
  commentPublication,
  deletePublication,
  deletePublicationComment,
  getPublication,
  getPublicationComments,
  type Publication,
  type PublicationComment,
  type PublicationMedia,
} from "@/src/services/publications-service";
import { formatShortDate } from "@/src/utils/event-helpers";

const FALLO = "No pudimos abrir esta publicación.";

/** Cuanto hace que se publico, en palabras. */
function haceCuanto(iso: string | null): string {
  if (!iso) {
    return "";
  }

  const minutos = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);

  if (minutos < 1) {
    return "ahora mismo";
  }
  if (minutos < 60) {
    return `hace ${minutos} min`;
  }

  const horas = Math.floor(minutos / 60);
  if (horas < 24) {
    return `hace ${horas} h`;
  }

  const dias = Math.floor(horas / 24);
  if (dias < 7) {
    return `hace ${dias} d`;
  }

  return new Date(iso).toLocaleDateString("es-EC", {
    day: "numeric",
    month: "long",
  });
}

interface PiezaProps {
  medio: PublicationMedia;
  ancho: number;
  alto: number;
}

/**
 * Una pieza del carrete: foto o video.
 *
 * Va en su propio componente porque un video necesita su reproductor, y los
 * hooks no pueden crearse dentro de un `map`.
 *
 * **No arranca solo.** Un carrete con tres videos que empiezan a la vez es
 * ruido, gasta datos de quien solo queria ver las fotos y en Ecuador eso se
 * paga. Se ve el primer fotograma con los controles nativos encima, y quien
 * quiera verlo lo pulsa.
 */
function PiezaDelCarrete({ medio, ancho, alto }: PiezaProps) {
  const reproductor = useVideoPlayer(
    medio.tipo === "video" ? medio.url : null,
    (instancia) => {
      instancia.loop = true;
    },
  );

  if (medio.tipo === "video") {
    return (
      <VideoView
        player={reproductor}
        style={{ width: ancho, height: alto }}
        contentFit="cover"
        nativeControls
        allowsFullscreen
      />
    );
  }

  return (
    <Image
      source={{ uri: medio.url }}
      style={{ width: ancho, height: alto }}
      resizeMode="cover"
    />
  );
}

/**
 * Una publicacion abierta a pantalla completa.
 *
 * Es lo que pasa al tocar una foto en el muro del organizador, y esta pensada
 * como una sola columna que se lee de arriba abajo: **las fotos, quien las
 * publica, lo que cuenta, el evento del que hablan y la conversacion**.
 *
 * La pieza que la distingue de un visor de fotos cualquiera es la tarjeta del
 * evento. Una publicacion no es solo un recuerdo: cuando habla de algo que
 * todavia no ha pasado, el mismo sitio donde se mira la foto es el sitio donde
 * se compra la entrada. Se publica una vez y se ve en dos —aqui y en la ficha
 * del evento—, sin que el organizador tenga que subir nada dos veces.
 *
 * Que el evento sea futuro o pasado **lo dice el servidor**, no el reloj del
 * telefono: con la fecha del movil mal puesta se ofreceria comprar la entrada
 * de una fiesta que ya ocurrio.
 */
export function PublicationScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const router = useRouter();
  const params = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const { showToast } = useToast();

  const id = (params.id as string) ?? "";

  const [publicacion, setPublicacion] = useState<Publication | null>(null);
  const [comentarios, setComentarios] = useState<PublicationComment[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [foto, setFoto] = useState(0);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [pedirSesion, setPedirSesion] = useState(false);

  const entrada = useRef<TextInput>(null);

  // Formato vertical 4:5. Es el que mas foto ensena sin empujar el texto y la
  // conversacion fuera de la pantalla de un telefono.
  const altoFoto = Math.round(width * 1.25);

  const cargar = useCallback(async () => {
    if (!id) {
      setError("No sabemos qué publicación abrir.");
      setCargando(false);
      return;
    }

    setCargando(true);
    setError(null);

    try {
      const [datos, hilo] = await Promise.all([
        getPublication(id),
        getPublicationComments(id),
      ]);

      setPublicacion(datos);
      setComentarios(hilo);
    } catch (caught) {
      setError(getValidationMessage(caught, FALLO));
    }

    setCargando(false);
  }, [id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const alDesplazar = (evento: NativeSyntheticEvent<NativeScrollEvent>) => {
    setFoto(Math.round(evento.nativeEvent.contentOffset.x / width));
  };

  const comentar = async () => {
    const limpio = texto.trim();

    if (!limpio || enviando) {
      return;
    }

    if (!user) {
      setPedirSesion(true);
      return;
    }

    setEnviando(true);

    let enviado = false;

    try {
      const nuevo = await commentPublication(id, limpio);

      // Se anade al final y se limpia la caja en el acto: esperar a recargar
      // la lista entera haria que el comentario propio tardase en aparecer.
      setComentarios((previos) => [...previos, nuevo]);
      setTexto("");
      enviado = true;
    } catch (caught) {
      showToast(
        getValidationMessage(caught, "No pudimos publicar tu comentario."),
        "error",
      );
    }

    setEnviando(false);

    /*
      El `?.` va fuera del `try`.

      El compilador de React se rinde ante cualquier encadenamiento opcional
      —o ternario, o `||`— dentro de un try/catch, y entonces deja el archivo
      entero sin memoizar. Aqui cuesta una variable; el archivo lo agradece.
    */
    if (enviado) {
      entrada.current?.blur();
    }
  };

  const borrarComentario = async (comentarioId: string) => {
    try {
      await deletePublicationComment(comentarioId);
      setComentarios((previos) =>
        previos.filter((comentario) => comentario.id !== comentarioId),
      );
    } catch (caught) {
      showToast(
        getValidationMessage(caught, "No pudimos borrar el comentario."),
        "error",
      );
    }
  };

  const borrarPublicacion = async () => {
    try {
      await deletePublication(id);
      showToast("Publicación eliminada.", "success");
      router.back();
    } catch (caught) {
      showToast(
        getValidationMessage(caught, "No pudimos borrar la publicación."),
        "error",
      );
    }
  };

  if (cargando) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.zona}>
          <StackBackHeader />
        </View>
        <LoadingState message="Cargando publicación..." />
      </SafeAreaView>
    );
  }

  if (error || !publicacion) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.zona}>
          <StackBackHeader />
        </View>
        <NetworkErrorState message={error ?? FALLO} onRetry={cargar} />
      </SafeAreaView>
    );
  }

  const esMia = user?.id === publicacion.organizador.id;
  const evento = publicacion.evento;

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
          <View style={{ height: altoFoto }}>
            <FlatList
              data={publicacion.medios}
              keyExtractor={(medio, indice) => `${indice}-${medio.url}`}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={alDesplazar}
              renderItem={({ item }) => (
                <PiezaDelCarrete
                  medio={item}
                  ancho={width}
                  alto={altoFoto}
                />
              )}
            />

            {/* La cabecera va **encima** de la foto, no por debajo: la foto es
                lo primero que hay que ver y una banda blanca sobre ella
                robaria el unico sitio donde luce. */}
            <View style={styles.cabeceraFlotante}>
              <StackBackHeader
                sobreFoto
                derecha={
                  esMia ? (
                    <Pressable
                      onPress={borrarPublicacion}
                      hitSlop={10}
                      style={styles.borrar}
                      accessibilityRole="button"
                      accessibilityLabel="Borrar esta publicación"
                    >
                      <Ionicons name="trash" size={17} color="#FFFFFF" />
                    </Pressable>
                  ) : null
                }
              />
            </View>

            {/* El contador solo aparece si hay mas de una: con una sola seria
                un adorno que dice «1/1». */}
            {publicacion.medios.length > 1 ? (
              <>
                <View style={styles.contador}>
                  <Text style={styles.contadorTexto}>
                    {foto + 1}/{publicacion.medios.length}
                  </Text>
                </View>

                <View style={styles.puntos} pointerEvents="none">
                  {publicacion.medios.map((medio, indice) => (
                    <View
                      key={`${indice}-${medio.url}`}
                      style={[
                        styles.punto,
                        indice === foto && styles.puntoActivo,
                      ]}
                    />
                  ))}
                </View>
              </>
            ) : null}
          </View>

          <Pressable
            style={styles.autor}
            onPress={() =>
              router.push({
                pathname: "/organizer-profile",
                params: { id: publicacion.organizador.id },
              })
            }
            accessibilityRole="button"
            accessibilityLabel={`Ver la página de ${publicacion.organizador.nombre}`}
          >
            <Avatar
              nombre={publicacion.organizador.nombre}
              foto={publicacion.organizador.foto}
              tamano={42}
            />

            <View style={styles.flex}>
              <Text style={styles.autorNombre} numberOfLines={1}>
                {publicacion.organizador.nombre}
              </Text>
              <Text style={styles.autorFecha}>
                {haceCuanto(publicacion.creada)}
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={17}
              color={colors.secondaryText}
            />
          </Pressable>

          {publicacion.texto ? (
            <Text style={styles.texto}>{publicacion.texto}</Text>
          ) : null}

          {evento ? (
            <View style={styles.tarjeta}>
              <View style={styles.tarjetaFila}>
                {evento.imagen ? (
                  <Image
                    source={{ uri: evento.imagen }}
                    style={styles.tarjetaCartel}
                  />
                ) : (
                  <View style={[styles.tarjetaCartel, styles.tarjetaSinFoto]}>
                    <Ionicons
                      name="calendar"
                      size={20}
                      color={colors.secondaryText}
                    />
                  </View>
                )}

                <View style={styles.flex}>
                  <Text style={styles.tarjetaRotulo}>
                    {evento.proximo ? "PRÓXIMAMENTE" : "YA OCURRIÓ"}
                  </Text>
                  <Text style={styles.tarjetaTitulo} numberOfLines={2}>
                    {evento.titulo}
                  </Text>
                  <Text style={styles.tarjetaDato}>
                    {evento.fecha ? formatShortDate(evento.fecha) : ""}
                    {evento.fecha && evento.proximo ? "  ·  " : ""}
                    {evento.proximo
                      ? evento.precio
                        ? `$${evento.precio}`
                        : "Gratis"
                      : ""}
                  </Text>
                </View>
              </View>

              {/*
                El boton cambia con la fecha, y por eso vive aqui y no en la
                ficha del evento: quien llega mirando fotos de una fiesta que
                viene esta a un toque de tener la entrada, y quien mira las de
                una que paso no ve un boton de compra imposible.
              */}
              <Pressable
                style={[styles.cta, !evento.proximo && styles.ctaSec]}
                onPress={() =>
                  router.push({
                    pathname: evento.proximo ? "/buy-ticket" : "/event-detail",
                    params: { id: evento.id },
                  })
                }
                accessibilityRole="button"
              >
                <Ionicons
                  name={evento.proximo ? "ticket" : "information-circle"}
                  size={17}
                  color={evento.proximo ? "#FFFFFF" : colors.heading}
                />
                <Text
                  style={[
                    styles.ctaTexto,
                    !evento.proximo && styles.ctaTextoSec,
                  ]}
                >
                  {evento.proximo ? "Comprar entrada" : "Ver el evento"}
                </Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.separador} />

          <Text style={styles.rotuloComentarios}>
            {comentarios.length === 0
              ? "COMENTARIOS"
              : `COMENTARIOS · ${comentarios.length}`}
          </Text>

          {comentarios.length === 0 ? (
            <Text style={styles.vacio}>
              Todavía no hay comentarios. Sé la primera persona en escribir.
            </Text>
          ) : (
            comentarios.map((comentario) => (
              <View key={comentario.id} style={styles.comentario}>
                <Avatar
                  nombre={comentario.autor.nombre}
                  foto={comentario.autor.foto}
                  tamano={30}
                  letras={1}
                  fondo={colors.surfaceAlt}
                  colorTexto={colors.heading}
                />

                <View style={styles.flex}>
                  <Text style={styles.comentarioAutor}>
                    {comentario.autor.nombre}
                    <Text style={styles.comentarioFecha}>
                      {"  "}
                      {haceCuanto(comentario.creado)}
                    </Text>
                  </Text>
                  <Text style={styles.comentarioTexto}>{comentario.texto}</Text>
                </View>

                {/* Borrar lo ve quien escribio el comentario y el dueno del
                    muro; la API lo vuelve a comprobar. */}
                {comentario.esMio || esMia ? (
                  <Pressable
                    onPress={() => borrarComentario(comentario.id)}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Borrar comentario"
                  >
                    <Ionicons
                      name="close"
                      size={16}
                      color={colors.secondaryText}
                    />
                  </Pressable>
                ) : null}
              </View>
            ))
          )}
        </ScrollView>

        {/*
          La caja de escribir va fija abajo y fuera del scroll: dentro habria
          que bajar hasta el final del hilo para poder responder.
        */}
        <View style={styles.barra}>
          <TextInput
            ref={entrada}
            value={texto}
            onChangeText={setTexto}
            placeholder={user ? "Escribe un comentario..." : "Inicia sesión para comentar"}
            placeholderTextColor={colors.secondaryText}
            style={styles.entrada}
            multiline
            maxLength={500}
            editable={Boolean(user)}
            onPressIn={user ? undefined : () => setPedirSesion(true)}
          />

          <Pressable
            onPress={user ? comentar : () => setPedirSesion(true)}
            disabled={enviando || (Boolean(user) && texto.trim().length === 0)}
            style={[
              styles.enviar,
              (enviando || (Boolean(user) && texto.trim().length === 0)) &&
                styles.enviarApagado,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Enviar comentario"
          >
            {enviando ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="arrow-up" size={19} color="#FFFFFF" />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <AuthRequiredModal
        visible={pedirSesion}
        onClose={() => setPedirSesion(false)}
        action="Para comentar en las publicaciones"
      />
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    flex: { flex: 1 },
    zona: { paddingHorizontal: Space.md, paddingTop: Space.sm },
    scroll: { paddingBottom: Space.lg },

    cabeceraFlotante: {
      position: "absolute",
      top: Space.sm,
      left: Space.md,
      right: Space.md,
    },
    borrar: {
      width: 40,
      height: 40,
      // Mismo radio que el boton de volver: son dos controles de la misma
      // cabecera y a distinto radio se leerian como piezas de sitios distintos.
      borderRadius: 13,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(10,16,26,0.30)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.32)",
    },

    contador: {
      position: "absolute",
      top: Space.sm + 52,
      right: Space.md,
      paddingHorizontal: 9,
      paddingVertical: 3,
      borderRadius: 999,
      backgroundColor: "rgba(10,16,26,0.55)",
    },
    contadorTexto: {
      ...Type.caption,
      fontSize: 11.5,
      fontFamily: Fuente.negrita,
      color: "#FFFFFF",
    },
    puntos: {
      position: "absolute",
      bottom: Space.md,
      left: 0,
      right: 0,
      flexDirection: "row",
      justifyContent: "center",
      gap: 5,
    },
    punto: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: "rgba(255,255,255,0.45)",
    },
    puntoActivo: { backgroundColor: "#FFFFFF", width: 18 },

    autor: {
      flexDirection: "row",
      alignItems: "center",
      gap: Space.sm + 2,
      paddingHorizontal: Space.md,
      paddingVertical: Space.md - 2,
    },
    avatar: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.primarySoft,
    },
    avatarTexto: {
      ...Type.caption,
      fontSize: 14,
      fontFamily: Fuente.extra,
      color: colors.primaryStrong,
    },
    autorNombre: {
      ...Type.bodyStrong,
      fontFamily: Fuente.negrita,
      color: colors.heading,
    },
    autorFecha: {
      ...Type.caption,
      color: colors.secondaryText,
      marginTop: 1,
    },

    texto: {
      ...Type.body,
      color: colors.text,
      paddingHorizontal: Space.md,
      paddingBottom: Space.md,
    },

    tarjeta: {
      marginHorizontal: Space.md,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      padding: Space.sm + 4,
      gap: Space.sm + 4,
    },
    tarjetaFila: { flexDirection: "row", gap: Space.sm + 4 },
    tarjetaCartel: { width: 58, height: 72, borderRadius: 12 },
    tarjetaSinFoto: {
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surfaceAlt,
    },
    tarjetaRotulo: {
      ...Type.overline,
      fontSize: 10,
      color: colors.accent,
      marginBottom: 3,
    },
    tarjetaTitulo: {
      ...Type.bodyStrong,
      fontSize: 15,
      lineHeight: 20,
      fontFamily: Fuente.negrita,
      color: colors.heading,
    },
    tarjetaDato: {
      ...Type.caption,
      color: colors.secondaryText,
      marginTop: 3,
    },

    cta: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: Space.sm,
      height: 46,
      borderRadius: 14,
      backgroundColor: colors.accent,
    },
    ctaSec: {
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: colors.border,
    },
    ctaTexto: {
      ...Type.bodyStrong,
      fontSize: 15,
      fontFamily: Fuente.negrita,
      color: "#FFFFFF",
    },
    ctaTextoSec: { color: colors.heading },

    separador: {
      height: 1,
      backgroundColor: colors.border,
      marginHorizontal: Space.md,
      marginTop: Space.lg,
      marginBottom: Space.md,
    },
    rotuloComentarios: {
      ...Type.overline,
      color: colors.secondaryText,
      paddingHorizontal: Space.md,
      marginBottom: Space.sm + 2,
    },
    vacio: {
      ...Type.body,
      color: colors.secondaryText,
      paddingHorizontal: Space.md,
    },

    comentario: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: Space.sm + 2,
      paddingHorizontal: Space.md,
      paddingVertical: Space.sm,
    },
    avatarPeque: {
      width: 30,
      height: 30,
      borderRadius: 15,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surfaceAlt,
    },
    avatarPequeTexto: {
      ...Type.caption,
      fontSize: 12,
      fontFamily: Fuente.extra,
      color: colors.heading,
    },
    comentarioAutor: {
      ...Type.caption,
      fontSize: 13,
      fontFamily: Fuente.negrita,
      color: colors.heading,
    },
    comentarioFecha: {
      ...Type.caption,
      fontSize: 11.5,
      fontFamily: Fuente.normal,
      fontWeight: "400",
      color: colors.secondaryText,
    },
    comentarioTexto: {
      ...Type.body,
      fontSize: 14,
      color: colors.text,
      marginTop: 2,
    },

    barra: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: Space.sm,
      paddingHorizontal: Space.md,
      paddingTop: Space.sm,
      paddingBottom: Space.sm + 4,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      backgroundColor: colors.background,
    },
    entrada: {
      flex: 1,
      minHeight: 44,
      maxHeight: 110,
      borderRadius: 22,
      paddingHorizontal: Space.md,
      paddingTop: 12,
      paddingBottom: 12,
      backgroundColor: colors.inputBackground,
      borderWidth: 1,
      borderColor: colors.border,
      ...Type.body,
      color: colors.text,
    },
    enviar: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.accent,
    },
    enviarApagado: { opacity: 0.4 },
  });
