import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from "react-native-reanimated";
import {
  ImageBackground,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { AuthRequiredModal } from "@/components/auth-required-modal";
import { EmptyState } from "@/components/empty-state";
import { EventGridHorizontal } from "@/components/event-grid-horizontal";
import { FeaturedEventCard } from "@/components/featured-event-card";
import { HomeHeader } from "@/components/home-header";
import { ModeSwitch } from "@/components/mode-switch";
import { LoadingState } from "@/components/loading-state";
import { NetworkErrorState } from "@/components/network-error-state";
import { PhotoBand } from "@/components/photo-band";
import {
  CustomRefresh,
  useRefreshSpacerStyle,
} from "@/components/custom-refresh";
import { Glyph, Space, Type, Fuente } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { useToast } from "@/src/context/toast-context";
import { useHomeSections, type HomeSection } from "@/src/hooks/useHomeSections";
import { getValidationMessage } from "@/src/services/api-client";
import {
  getFavoriteIds,
  toggleFavorite,
} from "@/src/services/favorites-service";
import type { EventItem } from "@/src/types";
import { GENRE_CARDS } from "@/src/utils/event-helpers";

/**
 * Milisegundos que el indicador de recarga permanece visible como minimo.
 *
 * Es el tiempo que necesita el ojo para leer la marca y ver un ciclo del
 * latido. Por debajo, el gesto se siente sin respuesta.
 */
const DURACION_MINIMA_REFRESCO = 900;

/**
 * Portada por secciones.
 *
 * Ya no existe el listado vertical infinito con el catalogo entero: cada
 * criterio —hoy, destacados, mejor valorados, entrada libre— es una seccion
 * propia que el servidor resuelve, y dentro de cada una se avanza en
 * horizontal. La busqueda vive en «Explorar», que es la pantalla construida
 * para eso; aqui el campo solo lleva alli.
 */
export function HomeScreen() {
  const router = useRouter();
  const colors = useAppColors();
  const styles = getStyles(colors);
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { sections, loading, error, load, loadIfStale } = useHomeSections();
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [authPromptVisible, setAuthPromptVisible] = useState(false);

  // Hueco que se abre solo mientras carga. Sin el, la animacion de recarga
  // solo se veia mientras el dedo sostenia la lista separada del borde.
  const espacioRefresco = useRefreshSpacerStyle(refreshing);

  // Desplazamiento compartido con el indicador de recarga tipografico.
  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler((evento) => {
    scrollY.value = evento.contentOffset.y;
  });

  /** Sin sesión no hay favoritos que pedir. */
  const loadFavorites = useCallback(async () => {
    if (!user) {
      setFavoriteIds([]);
      return;
    }

    let ids: string[];

    try {
      ids = await getFavoriteIds();
    } catch {
      // Los favoritos son un adorno de la portada: si fallan, las secciones
      // se muestran igual y el corazon simplemente aparece sin marcar.
      return;
    }

    setFavoriteIds(ids);
  }, [user]);

  // Solo `useFocusEffect`: tambien se dispara al montar, asi que anadir un
  // `useEffect` duplicaba las seis peticiones de la portada en cada arranque.
  // Al volver a la pestana se consulta la frescura en vez de recargar a ciegas;
  // los favoritos si se releen siempre, porque son una sola peticion y pueden
  // haber cambiado desde la pantalla de favoritos.
  useFocusEffect(
    useCallback(() => {
      loadIfStale();
      loadFavorites();
    }, [loadIfStale, loadFavorites]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    const inicio = Date.now();

    await Promise.all([load(), loadFavorites()]);

    // Duracion minima visible. Sin esto, una respuesta rapida —o un fallo de
    // red, que tarda milisegundos— apaga el indicador antes de que el ojo lo
    // registre, y el gesto parece no haber hecho nada.
    const transcurrido = Date.now() - inicio;

    if (transcurrido < DURACION_MINIMA_REFRESCO) {
      await new Promise((listo) =>
        setTimeout(listo, DURACION_MINIMA_REFRESCO - transcurrido),
      );
    }

    setRefreshing(false);
  };

  const handleToggleFavorite = async (eventId: string) => {
    if (!user) {
      // Se explica el motivo en un modal en vez de expulsar al login: el
      // invitado debe poder seguir explorando.
      setAuthPromptVisible(true);
      return;
    }

    const eraFavorito = favoriteIds.includes(eventId);

    // Actualizacion optimista: el corazon responde en el mismo fotograma y la
    // red se resuelve detras. Si falla, se revierte.
    setFavoriteIds((current) =>
      eraFavorito
        ? current.filter((id) => id !== eventId)
        : [...current, eventId],
    );

    try {
      await toggleFavorite(eventId, eraFavorito);
    } catch (caught) {
      setFavoriteIds((current) =>
        eraFavorito
          ? [...current, eventId]
          : current.filter((id) => id !== eventId),
      );
      showToast(
        getValidationMessage(caught, "No se pudo actualizar tus favoritos."),
        "error",
      );
      return;
    }

    showToast(
      eraFavorito ? "Eliminado de favoritos." : "Agregado a favoritos.",
      "success",
    );
  };

  const openEvent = (event: EventItem) => {
    router.push({ pathname: "/event-detail", params: { id: event.id } });
  };

  const openExplore = (params?: Record<string, string>) => {
    router.push({ pathname: "/(tabs)/search", params: params ?? {} });
  };

  const mostrarSecciones = !loading && !error;

  // Primer evento de «Destacados» para la tarjeta grande de arriba. Sale de las
  // secciones que ya estan cargadas, asi que no cuesta una peticion adicional.
  const destacado =
    sections.find((seccion) => seccion.id === "destacados")?.events[0] ??
    sections[0]?.events[0];

  const renderSection = ({ item }: { item: HomeSection }) => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{item.title}</Text>
        {/* Solo las secciones que «Explorar» sabe reproducir ofrecen el
            enlace: mandar alli sin el filtro equivalente devolveria un
            listado distinto del que el usuario estaba viendo. */}
        {item.exploreFilters ? (
          <Pressable
            onPress={() => openExplore(item.exploreFilters)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Ver todos los eventos de ${item.title}`}
          >
            <Text style={styles.sectionLink}>Ver todos {Glyph.chevron}</Text>
          </Pressable>
        ) : null}
      </View>

      <EventGridHorizontal
        events={item.events}
        savedIds={favoriteIds}
        onPressEvent={openEvent}
        onToggleSave={(event) => handleToggleFavorite(event.id)}
      />
    </View>
  );

  return (
    // `edges` sin «top»: la franja tiene que llegar hasta el borde superior de
    // la pantalla. Con el margen de seguridad puesto aqui quedaba una banda del
    // color de fondo sobre el degradado.
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      {/* La fotografia marca donde estas, no por donde pasas. */}
      <PhotoBand variante="inicio" />

      {/* Va detras de la lista: se descubre en el hueco que abre el spacer. */}
      <CustomRefresh scrollY={scrollY} refreshing={refreshing} />

      <Animated.FlatList
        contentContainerStyle={styles.content}
        data={mostrarSecciones ? sections : []}
        keyExtractor={(item) => item.id}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        renderItem={renderSection}
        showsVerticalScrollIndicator={false}
        initialNumToRender={3}
        refreshControl={
          // El gesto lo sigue aportando RefreshControl, que es lo que permite
          // arrastrar mas alla del borde en Android; su rueda se hace
          // invisible para que el indicador visible sea el tipografico.
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="transparent"
            colors={["transparent"]}
            progressBackgroundColor="transparent"
          />
        }
        ListEmptyComponent={
          mostrarSecciones ? (
            <View style={styles.section}>
              <EmptyState
                title="Todavía no hay eventos"
                description="En cuanto los organizadores publiquen, aparecerán aquí."
                actionLabel="Explorar"
                onAction={() => openExplore()}
              />
            </View>
          ) : null
        }
        ListHeaderComponent={
          // Elemento, no componente: pasar una funcion aqui remontaria la
          // cabecera en cada render.
          <View>
            {/* Abre el hueco del indicador y lo mantiene abierto durante la
                carga, sin que el usuario tenga que sostener la pantalla. */}
            <Animated.View style={espacioRefresco} />

            <View style={{ paddingTop: insets.top + Space.sm }}>
              <HomeHeader
                ciudad="Manta, EC"
                onPressUbicacion={() => openExplore()}
                onPressBuscar={() => openExplore()}
              />

              {/* Cambio entre las dos caras de la aplicacion. Solo aparece
                  para quien la API deja publicar. */}
              <View style={styles.interruptor}>
                <ModeSwitch mode="asistir" />
              </View>

              {!user ? (
                <View style={styles.accionFila}>
                  <Pressable
                    onPress={() => router.push("/login")}
                    style={styles.accion}
                  >
                    <Text style={styles.accionTexto}>Iniciar sesión</Text>
                  </Pressable>
                </View>
              ) : null}

              {/* El destacado es el primer evento de la seccion «Destacados».
                  Si esa seccion no existe todavia, no se pinta hueco. */}
              {destacado ? (
                <View style={styles.destacadoWrapper}>
                  <FeaturedEventCard
                    event={destacado}
                    onPress={() => openEvent(destacado)}
                  />
                </View>
              ) : null}
            </View>
            {loading ? <LoadingState message="Cargando eventos..." /> : null}

            {error ? (
              <View style={styles.section}>
                <NetworkErrorState message={error} onRetry={load} />
              </View>
            ) : null}

            {mostrarSecciones ? (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Explorar por género</Text>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.genreRow}
                >
                  {GENRE_CARDS.map((genre) => (
                    <Pressable
                      key={genre.category}
                      style={styles.genreCard}
                      onPress={() => openExplore({ category: genre.category })}
                    >
                      <ImageBackground
                        source={{ uri: genre.image }}
                        style={styles.genreImage}
                        imageStyle={styles.genreImageRadius}
                      >
                        <View style={styles.genreOverlay}>
                          <Text style={styles.genreLabel}>{genre.label}</Text>
                        </View>
                      </ImageBackground>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}
          </View>
        }
      />

      <AuthRequiredModal
        visible={authPromptVisible}
        onClose={() => setAuthPromptVisible(false)}
        action="Para guardar eventos en favoritos"
      />
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: "transparent" },
    // Deja sitio a la barra flotante para que la ultima seccion no quede
    // atrapada debajo del cristal.
    // La barra de pestanas ya reserva su hueco; aqui solo hace falta aire.
    content: { paddingBottom: Space.lg },
    interruptor: { paddingHorizontal: Space.lg },
    accionFila: {
      paddingHorizontal: Space.lg,
      paddingBottom: Space.md,
    },
    accion: {
      alignSelf: "flex-start",
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.accent,
      paddingHorizontal: Space.md,
      paddingVertical: Space.sm,
    },
    accionTexto: {
      ...Type.caption,
      fontFamily: Fuente.negrita,
      color: colors.accent,
    },
    destacadoWrapper: {
      paddingHorizontal: Space.lg,
      paddingBottom: Space.xs,
    },
    section: { paddingTop: Space.lg },
    sectionHeader: {
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent: "space-between",
      gap: Space.sm,
      paddingHorizontal: Space.lg,
      marginBottom: Space.md,
    },
    sectionTitle: {
      ...Type.heading,
      fontSize: 19,
      lineHeight: 24,
      fontFamily: Fuente.extra,
      color: colors.heading,
      letterSpacing: -0.3,
      flexShrink: 1,
    },
    sectionLink: {
      ...Type.caption,
      // Va sobre la fotografia, sin tarjeta debajo: el coral se queda en
      // 2.4:1 contra el punto mas oscuro del fondo tratado.
      color: colors.secondaryOnPhoto,
      fontWeight: "800",
      fontFamily: Fuente.extra,
    },
    genreRow: { paddingHorizontal: Space.lg, gap: Space.sm + 4 },
    genreCard: { width: 130 },
    genreImage: { height: 150, justifyContent: "flex-end" },
    genreImageRadius: { borderRadius: 16 },
    genreOverlay: {
      backgroundColor: "rgba(0,0,0,0.35)",
      borderBottomLeftRadius: 16,
      borderBottomRightRadius: 16,
      padding: Space.sm + 2,
    },
    genreLabel: {
      ...Type.bodyStrong,
      color: "#FFFFFF",
      fontWeight: "800",
      fontFamily: Fuente.extra,
    },
  });
