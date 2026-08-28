import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AuthRequiredModal } from "@/components/auth-required-modal";
import { Avatar } from "@/components/avatar";
import { EmptyState } from "@/components/empty-state";
import { LoadingState } from "@/components/loading-state";
import { NetworkErrorState } from "@/components/network-error-state";
import { StackBackHeader } from "@/components/stack-back-header";
import { Fuente, Space, Type } from "@/constants/theme";
import { useAuth } from "@/src/context/auth-context";
import { useAppColors } from "@/src/context/theme-context";
import { useToast } from "@/src/context/toast-context";
import { getValidationMessage } from "@/src/services/api-client";
import {
  getOrganizerPublications,
  type Publication,
} from "@/src/services/publications-service";
import {
  followOrganizer,
  getOrganizerEvents,
  getOrganizerProfile,
  getOrganizerReviews,
  unfollowOrganizer,
  type OrganizerProfile,
  type OrganizerReview,
} from "@/src/services/organizers-service";
import type { EventItem } from "@/src/types";

const FALLO = "No pudimos abrir este organizador.";

/**
 * Un destacado: filtra el catalogo del organizador.
 *
 * No son adorno copiado de Instagram. Cada uno responde a una pregunta que la
 * gente hace de verdad —«¿que tiene proximamente?», «¿tiene algo gratis?»— y
 * el ultimo abre las fotos de su local, que hasta ahora estaban guardadas en
 * la base de datos sin que ninguna pantalla las mostrara.
 */
interface Destacado {
  clave: string;
  etiqueta: string;
  portada: string | null;
}

type Pestana = "carteles" | "publicaciones" | "resenas";

export function OrganizerProfileScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const router = useRouter();
  const params = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const { showToast } = useToast();

  const id = (params.id as string) ?? "";

  const [perfil, setPerfil] = useState<OrganizerProfile | null>(null);
  const [eventos, setEventos] = useState<EventItem[]>([]);
  const [resenas, setResenas] = useState<OrganizerReview[]>([]);
  const [publicaciones, setPublicaciones] = useState<Publication[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [siguiendoEnCurso, setSiguiendoEnCurso] = useState(false);
  const [pedirSesion, setPedirSesion] = useState(false);
  const [pestana, setPestana] = useState<Pestana>("carteles");
  const [filtro, setFiltro] = useState<string>("todos");

  // Tres columnas a sangre, con un pelo de separacion: es lo que hace que se
  // lea como una cuadricula de carteles y no como una lista de tarjetas.
  const lado = Math.floor((width - 2 * 3) / 3);

  const cargar = useCallback(async () => {
    if (!id) {
      setError("No sabemos qué organizador abrir.");
      setCargando(false);
      return;
    }

    setCargando(true);
    setError(null);

    try {
      const [datos, pagina, criticas, muro] = await Promise.all([
        getOrganizerProfile(id),
        getOrganizerEvents(id),
        getOrganizerReviews(id),
        getOrganizerPublications(id),
      ]);

      setPerfil(datos);
      setEventos(pagina.eventos);
      setResenas(criticas);
      setPublicaciones(muro.publicaciones);
    } catch (caught) {
      setError(getValidationMessage(caught, FALLO));
    }

    setCargando(false);
  }, [id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  /** Los destacados salen de lo que el organizador tiene de verdad. */
  const destacados = useMemo<Destacado[]>(() => {
    const hoy = new Date().toISOString().slice(0, 10);
    const lista: Destacado[] = [];

    const proximos = eventos.filter((evento) => evento.date >= hoy);
    if (proximos.length > 0) {
      lista.push({
        clave: "proximos",
        etiqueta: "Próximos",
        portada: proximos[0].image,
      });
    }

    const gratis = eventos.filter((evento) => !evento.price);
    if (gratis.length > 0) {
      lista.push({
        clave: "gratis",
        etiqueta: "Gratis",
        portada: gratis[0].image,
      });
    }

    // Una burbuja por categoria que use de verdad, no por la lista entera.
    const categorias = [...new Set(eventos.map((evento) => evento.category))];
    for (const categoria of categorias.slice(0, 3)) {
      lista.push({
        clave: `cat:${categoria}`,
        etiqueta: categoria,
        portada:
          eventos.find((evento) => evento.category === categoria)?.image ??
          null,
      });
    }

    if (perfil && perfil.fotosLocal.length > 0) {
      lista.push({
        clave: "local",
        etiqueta: "El local",
        portada: perfil.fotosLocal[0],
      });
    }

    return lista;
  }, [eventos, perfil]);

  /** Lo que se pinta en la cuadricula según el destacado elegido. */
  const cuadricula = useMemo<
    { id: string; imagen: string; titulo: string; precio: string }[]
  >(() => {
    if (filtro === "local" && perfil) {
      return perfil.fotosLocal.map((foto, indice) => ({
        id: `local-${indice}`,
        imagen: foto,
        titulo: "",
        precio: "",
      }));
    }

    const hoy = new Date().toISOString().slice(0, 10);
    let visibles = eventos;

    if (filtro === "proximos") {
      visibles = eventos.filter((evento) => evento.date >= hoy);
    } else if (filtro === "gratis") {
      visibles = eventos.filter((evento) => !evento.price);
    } else if (filtro.startsWith("cat:")) {
      const categoria = filtro.slice(4);
      visibles = eventos.filter((evento) => evento.category === categoria);
    }

    return visibles.map((evento) => ({
      id: evento.id,
      imagen: evento.image,
      titulo: evento.title,
      precio: evento.price ? `$${evento.price}` : "GRATIS",
    }));
  }, [eventos, filtro, perfil]);

  const alternarSeguimiento = async () => {
    if (!perfil || siguiendoEnCurso) {
      return;
    }

    if (!user) {
      setPedirSesion(true);
      return;
    }

    // El ternario va fuera del `try`: el compilador de React se rinde ante
    // cualquier condicional dentro de un try/catch.
    const cambiar = perfil.loSigo ? unfollowOrganizer : followOrganizer;

    setSiguiendoEnCurso(true);

    try {
      setPerfil(await cambiar(perfil.id));
    } catch (caught) {
      showToast(
        getValidationMessage(caught, "No pudimos guardar el cambio."),
        "error",
      );
    }

    setSiguiendoEnCurso(false);
  };

  const compartir = async () => {
    if (!perfil) {
      return;
    }

    const nombre = perfil.nombreLocal ?? perfil.nombre;

    // Se comparte texto y no un enlace porque la aplicacion todavia no tiene
    // enlaces profundos: un `evenfonic://` no lo abriria nadie que no la
    // tenga instalada.
    await Share.share({
      message: `${nombre} publica eventos en Manta. Míralos en Evenfonic.`,
    });
  };

  if (cargando) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.zona}>
          <StackBackHeader />
        </View>
        <LoadingState message="Cargando organizador..." />
      </SafeAreaView>
    );
  }

  if (error || !perfil) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.zona}>
          <StackBackHeader />
        </View>
        <NetworkErrorState message={error ?? FALLO} onRetry={cargar} />
      </SafeAreaView>
    );
  }

  const alias = (perfil.nombreLocal ?? perfil.nombre)
    .toLowerCase()
    .replace(/[^a-z0-9áéíóúñ]+/gi, "");

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.cabecera}>
          <StackBackHeader />
          <Text style={styles.alias} numberOfLines={1}>
            {alias}
          </Text>
        </View>

        <View style={styles.identidad}>
          <Avatar
            nombre={perfil.nombre}
            foto={perfil.foto}
            tamano={76}
          />

          <View style={styles.cifras}>
            <View style={styles.cifra}>
              <Text style={styles.cifraValor}>{perfil.eventosPublicados}</Text>
              <Text style={styles.cifraEtiqueta}>eventos</Text>
            </View>
            <View style={styles.cifra}>
              <Text style={styles.cifraValor}>{perfil.seguidores}</Text>
              <Text style={styles.cifraEtiqueta}>seguidores</Text>
            </View>
            {perfil.promedioCalificacion !== null ? (
              <View style={styles.cifra}>
                <Text style={styles.cifraValor}>
                  {perfil.promedioCalificacion.toFixed(1).replace(".", ",")}
                </Text>
                <Text style={styles.cifraEtiqueta}>valoración</Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.zona}>
          <View style={styles.nombreFila}>
            <Text style={styles.nombre} numberOfLines={1}>
              {perfil.nombreLocal ?? perfil.nombre}
            </Text>
            {perfil.verificado ? (
              <Ionicons
                name="checkmark-circle"
                size={15}
                color={colors.success}
              />
            ) : null}
          </View>

          {perfil.tipoEventos ? (
            <Text style={styles.bio}>{perfil.tipoEventos}</Text>
          ) : null}
          {perfil.ciudad ? (
            <Text style={styles.bio}>{perfil.ciudad}</Text>
          ) : null}
          {perfil.webORed ? (
            <Text style={styles.enlace} numberOfLines={1}>
              {perfil.webORed}
            </Text>
          ) : null}

          <View style={styles.acciones}>
            <Pressable
              onPress={alternarSeguimiento}
              disabled={siguiendoEnCurso}
              style={[styles.boton, perfil.loSigo && styles.botonYa]}
              accessibilityRole="button"
              accessibilityState={{ selected: perfil.loSigo }}
            >
              {siguiendoEnCurso ? (
                <ActivityIndicator
                  size="small"
                  color={perfil.loSigo ? colors.heading : "#FFFFFF"}
                />
              ) : (
                <Text
                  style={[
                    styles.botonTexto,
                    perfil.loSigo && styles.botonTextoYa,
                  ]}
                >
                  {perfil.loSigo ? "Siguiendo" : "Seguir"}
                </Text>
              )}
            </Pressable>

            <Pressable
              onPress={compartir}
              style={[styles.boton, styles.botonSec]}
              accessibilityRole="button"
            >
              <Text style={[styles.botonTexto, styles.botonTextoYa]}>
                Compartir
              </Text>
            </Pressable>
          </View>
        </View>

        {pestana === "carteles" && destacados.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.destacados}
          >
            {[
              { clave: "todos", etiqueta: "Todo", portada: null },
              ...destacados,
            ].map((destacado) => {
              const activo = filtro === destacado.clave;

              return (
                <Pressable
                  key={destacado.clave}
                  style={styles.destacado}
                  onPress={() => setFiltro(destacado.clave)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: activo }}
                >
                  <View style={[styles.aro, activo && styles.aroActivo]}>
                    <View style={styles.aroInterior}>
                      {destacado.portada ? (
                        <Image
                          source={{ uri: destacado.portada }}
                          style={styles.aroImagen}
                        />
                      ) : (
                        <Ionicons
                          name="apps"
                          size={20}
                          color={colors.secondaryText}
                        />
                      )}
                    </View>
                  </View>
                  <Text style={styles.destacadoTexto} numberOfLines={1}>
                    {destacado.etiqueta}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        <View style={styles.pestanas}>
          <Pressable
            style={[
              styles.pestana,
              pestana === "carteles" && styles.pestanaActiva,
            ]}
            onPress={() => setPestana("carteles")}
            accessibilityRole="tab"
            accessibilityState={{ selected: pestana === "carteles" }}
          >
            <Text
              style={[
                styles.pestanaTexto,
                pestana === "carteles" && styles.pestanaTextoActivo,
              ]}
            >
              CARTELES
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.pestana,
              pestana === "publicaciones" && styles.pestanaActiva,
            ]}
            onPress={() => setPestana("publicaciones")}
            accessibilityRole="tab"
            accessibilityState={{ selected: pestana === "publicaciones" }}
          >
            <Text
              style={[
                styles.pestanaTexto,
                pestana === "publicaciones" && styles.pestanaTextoActivo,
              ]}
            >
              MURO
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.pestana,
              pestana === "resenas" && styles.pestanaActiva,
            ]}
            onPress={() => setPestana("resenas")}
            accessibilityRole="tab"
            accessibilityState={{ selected: pestana === "resenas" }}
          >
            <Text
              style={[
                styles.pestanaTexto,
                pestana === "resenas" && styles.pestanaTextoActivo,
              ]}
            >
              RESEÑAS {perfil.totalResenas > 0 ? perfil.totalResenas : ""}
            </Text>
          </Pressable>
        </View>

        {pestana === "carteles" ? (
          cuadricula.length === 0 ? (
            <View style={styles.zona}>
              <EmptyState
                icon="images-outline"
                title="Nada por aquí todavía"
                description="Cuando publique eventos, sus carteles aparecerán en esta cuadrícula."
              />
            </View>
          ) : (
            <View style={styles.malla}>
              {cuadricula.map((celda) => (
                <Pressable
                  key={celda.id}
                  style={{ width: lado, height: Math.round(lado * 1.18) }}
                  disabled={filtro === "local"}
                  onPress={() =>
                    router.push({
                      pathname: "/event-detail",
                      params: { id: celda.id },
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={celda.titulo || "Foto del local"}
                >
                  <Image source={{ uri: celda.imagen }} style={styles.cartel} />
                  <View style={styles.velo} />

                  {celda.precio ? (
                    <Text
                      style={[
                        styles.precio,
                        celda.precio === "GRATIS" && styles.precioGratis,
                      ]}
                    >
                      {celda.precio}
                    </Text>
                  ) : null}

                  {celda.titulo ? (
                    <Text style={styles.cartelTitulo} numberOfLines={2}>
                      {celda.titulo}
                    </Text>
                  ) : null}
                </Pressable>
              ))}
            </View>
          )
        ) : pestana === "publicaciones" ? (
          publicaciones.length === 0 ? (
            <View style={styles.zona}>
              <EmptyState
                icon="albums-outline"
                title="El muro está vacío"
                description="Aquí aparecerán sus fotos: cómo quedó lo que ya pasó y adelantos de lo que viene."
              />
            </View>
          ) : (
            <View style={styles.malla}>
              {publicaciones.map((publicacion) => (
                <Pressable
                  key={publicacion.id}
                  style={{ width: lado, height: lado }}
                  onPress={() =>
                    router.push({
                      pathname: "/publication",
                      params: { id: publicacion.id },
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={
                    publicacion.texto ?? "Publicación con fotos"
                  }
                >
                  <Image
                    source={{ uri: publicacion.medios[0]?.url }}
                    style={styles.cartel}
                  />

                  {/* Las dos senales de Instagram, y por el mismo motivo: sin
                      ellas la cuadricula no distingue una foto suelta de un
                      carrete de ocho, ni una publicacion muerta de una con
                      conversacion. */}
                  {/* Un carrete de varias, o un video: dos cosas distintas que
                      hay que poder distinguir sin entrar. */}
                  {publicacion.medios.length > 1 ? (
                    <View style={styles.marcaVarias}>
                      <Ionicons name="copy" size={13} color="#FFFFFF" />
                    </View>
                  ) : publicacion.medios[0]?.tipo === "video" ? (
                    <View style={styles.marcaVarias}>
                      <Ionicons name="play" size={13} color="#FFFFFF" />
                    </View>
                  ) : null}

                  {publicacion.totalComentarios > 0 ? (
                    <View style={styles.marcaComentarios}>
                      <Ionicons name="chatbubble" size={11} color="#FFFFFF" />
                      <Text style={styles.marcaTexto}>
                        {publicacion.totalComentarios}
                      </Text>
                    </View>
                  ) : null}

                  {/* Si la publicacion habla de algo que aun no ha pasado, se
                      dice aqui: es lo unico de la cuadricula que se puede
                      comprar. */}
                  {publicacion.evento?.proximo ? (
                    <View style={styles.marcaEntrada}>
                      <Text style={styles.marcaEntradaTexto}>ENTRADAS</Text>
                    </View>
                  ) : null}
                </Pressable>
              ))}
            </View>
          )
        ) : resenas.length === 0 ? (
          <View style={styles.zona}>
            <EmptyState
              icon="star-outline"
              title="Sin reseñas todavía"
              description="Cuando alguien valore uno de sus eventos, aparecerá aquí."
            />
          </View>
        ) : (
          <View style={styles.zona}>
            {resenas.map((resena) => (
              <View key={resena.id} style={styles.resena}>
                <View style={styles.resenaCabecera}>
                  <Text style={styles.resenaAutor}>{resena.autor}</Text>
                  <Text style={styles.resenaNota}>
                    {"★".repeat(resena.calificacion)}
                  </Text>
                </View>
                <Text style={styles.resenaEvento}>{resena.evento}</Text>
                {resena.comentario ? (
                  <Text style={styles.resenaTexto}>{resena.comentario}</Text>
                ) : null}
              </View>
            ))}
          </View>
        )}

        <View style={styles.hueco} />
      </ScrollView>

      <AuthRequiredModal
        visible={pedirSesion}
        onClose={() => setPedirSesion(false)}
        action="Para seguir a un organizador"
      />
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: "transparent" },
    zona: { paddingHorizontal: Space.lg },
    hueco: { height: 120 },

    cabecera: {
      flexDirection: "row",
      alignItems: "center",
      gap: Space.md - 4,
      paddingHorizontal: Space.lg,
      paddingTop: Space.sm,
    },
    alias: {
      ...Type.bodyStrong,
      fontSize: 16,
      fontFamily: Fuente.extra,
      letterSpacing: -0.3,
      color: colors.heading,
      flex: 1,
      // La cabecera del componente reserva hueco para su titulo; aqui el
      // nombre va al lado y hay que subirlo a la altura del boton.
      marginBottom: Space.md - 2,
    },

    identidad: {
      flexDirection: "row",
      alignItems: "center",
      gap: Space.lg,
      paddingHorizontal: Space.lg,
      marginTop: Space.xs,
    },
    avatar: {
      width: 76,
      height: 76,
      borderRadius: 38,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.primary,
    },
    avatarTexto: {
      fontSize: 26,
      fontWeight: "800",
      fontFamily: Fuente.extra,
      letterSpacing: -0.6,
      color: colors.heading,
    },
    cifras: {
      flex: 1,
      flexDirection: "row",
      justifyContent: "space-around",
    },
    cifra: { alignItems: "center" },
    cifraValor: {
      fontSize: 17,
      fontWeight: "800",
      fontFamily: Fuente.extra,
      letterSpacing: -0.3,
      color: colors.heading,
    },
    cifraEtiqueta: {
      ...Type.caption,
      fontSize: 11,
      fontFamily: Fuente.media,
      fontWeight: "500",
      color: colors.secondaryText,
    },

    nombreFila: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      marginTop: Space.md,
    },
    nombre: {
      ...Type.bodyStrong,
      fontSize: 15.5,
      fontFamily: Fuente.extra,
      color: colors.heading,
      flexShrink: 1,
    },
    bio: { ...Type.body, fontSize: 13.5, color: colors.text, marginTop: 2 },
    enlace: {
      ...Type.body,
      fontSize: 13.5,
      fontFamily: Fuente.negrita,
      color: colors.primaryStrong,
      marginTop: 2,
    },

    acciones: { flexDirection: "row", gap: Space.sm, marginTop: Space.md },
    boton: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      minHeight: 42,
      borderRadius: 12,
      backgroundColor: colors.accent,
    },
    botonYa: {
      backgroundColor: colors.inputBackground,
      borderWidth: 1,
      borderColor: colors.borderStrong,
    },
    botonSec: {
      backgroundColor: colors.inputBackground,
      borderWidth: 1,
      borderColor: colors.border,
    },
    botonTexto: {
      ...Type.caption,
      fontSize: 13.5,
      fontFamily: Fuente.extra,
      color: "#FFFFFF",
    },
    botonTextoYa: { color: colors.heading },

    destacados: {
      paddingHorizontal: Space.lg,
      paddingTop: Space.lg,
      gap: Space.md,
    },
    destacado: { alignItems: "center", width: 66 },
    /** El aro de color es el que marca cual esta elegido. */
    aro: {
      width: 62,
      height: 62,
      borderRadius: 31,
      padding: 2,
      backgroundColor: colors.border,
    },
    aroActivo: { backgroundColor: colors.accent },
    aroInterior: {
      flex: 1,
      borderRadius: 29,
      borderWidth: 2,
      borderColor: colors.background,
      overflow: "hidden",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surfaceAlt,
    },
    aroImagen: { width: "100%", height: "100%" },
    destacadoTexto: {
      ...Type.caption,
      fontSize: 10.5,
      fontFamily: Fuente.media,
      fontWeight: "500",
      color: colors.text,
      marginTop: 5,
    },

    pestanas: {
      flexDirection: "row",
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
      marginTop: Space.lg,
    },
    pestana: { flex: 1, alignItems: "center", paddingVertical: Space.md - 4 },
    pestanaActiva: { borderTopWidth: 2, borderTopColor: colors.heading },
    pestanaTexto: {
      ...Type.overline,
      fontSize: 10.5,
      color: colors.secondaryText,
    },
    pestanaTextoActivo: { color: colors.heading },

    malla: { flexDirection: "row", flexWrap: "wrap", gap: 3 },
    cartel: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: colors.border,
    },
    /** Sin este velo, un cartel claro deja el titulo blanco ilegible. */
    velo: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: "rgba(6,12,20,0.30)",
    },
    precio: {
      position: "absolute",
      top: 6,
      left: 6,
      ...Type.overline,
      fontSize: 8.5,
      letterSpacing: 0.6,
      color: "#FFFFFF",
      backgroundColor: "rgba(214,64,64,0.94)",
      borderRadius: 999,
      paddingHorizontal: 7,
      paddingVertical: 2,
      overflow: "hidden",
    },
    precioGratis: { backgroundColor: "rgba(31,122,77,0.94)" },
    cartelTitulo: {
      position: "absolute",
      left: 7,
      right: 7,
      bottom: 6,
      ...Type.caption,
      fontSize: 10.5,
      lineHeight: 13,
      fontFamily: Fuente.extra,
      color: "#FFFFFF",
    },

    /*
      Marcas de la cuadricula del muro.

      Van sin velo encima de la foto —a diferencia de los carteles, que si lo
      llevan— porque son iconos pequenos con sombra propia y oscurecer la foto
      entera para tres pixeles blancos seria pagar demasiado por ellos.
    */
    marcaVarias: {
      position: "absolute",
      top: 6,
      right: 6,
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(6,12,20,0.45)",
    },
    marcaComentarios: {
      position: "absolute",
      bottom: 6,
      right: 6,
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      borderRadius: 999,
      paddingHorizontal: 6,
      paddingVertical: 2,
      backgroundColor: "rgba(6,12,20,0.55)",
    },
    marcaTexto: {
      ...Type.caption,
      fontSize: 10,
      fontFamily: Fuente.negrita,
      color: "#FFFFFF",
    },
    marcaEntrada: {
      position: "absolute",
      bottom: 6,
      left: 6,
      borderRadius: 999,
      paddingHorizontal: 7,
      paddingVertical: 2,
      backgroundColor: colors.accent,
    },
    marcaEntradaTexto: {
      ...Type.overline,
      fontSize: 8,
      letterSpacing: 0.6,
      color: "#FFFFFF",
    },

    resena: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: Space.md - 2,
      marginTop: Space.sm + 2,
    },
    resenaCabecera: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: Space.sm,
    },
    resenaAutor: {
      ...Type.bodyStrong,
      fontSize: 14,
      fontFamily: Fuente.extra,
      color: colors.heading,
    },
    resenaNota: { fontSize: 12, color: colors.accentText },
    resenaEvento: {
      ...Type.caption,
      fontSize: 11.5,
      color: colors.secondaryText,
      marginTop: 2,
    },
    resenaTexto: {
      ...Type.body,
      fontSize: 13.5,
      color: colors.text,
      marginTop: Space.sm,
    },
  });
