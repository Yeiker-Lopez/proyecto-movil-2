import { LinearGradient } from "expo-linear-gradient";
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
import { SafeAreaView } from "react-native-safe-area-context";

import { AuthRequiredModal } from "@/components/auth-required-modal";
import { EmptyState } from "@/components/empty-state";
import { EventGridHorizontal } from "@/components/event-grid-horizontal";
import { LoadingState } from "@/components/loading-state";
import { Logo } from "@/components/logo";
import { NetworkErrorState } from "@/components/network-error-state";
import { TypographicRefresh } from "@/components/typographic-refresh";
import { Glyph, Space, Type } from "@/constants/theme";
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
  const { showToast } = useToast();
  const { sections, loading, error, load, loadIfStale } = useHomeSections();
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [authPromptVisible, setAuthPromptVisible] = useState(false);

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
    await Promise.all([load(), loadFavorites()]);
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

  // Lo decide la API, no el rol: un organizador pendiente de revision todavia
  // no puede publicar y no debe ver el boton.
  const puedePublicar = user?.canPublish ?? false;
  const mostrarSecciones = !loading && !error;

  const renderSection = ({ item }: { item: HomeSection }) => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>{item.title}</Text>
          <Text style={styles.sectionSubtitle}>{item.subtitle}</Text>
        </View>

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
    <SafeAreaView style={styles.container}>
      {/* Va detras de la lista: se descubre al separar el contenido del borde. */}
      <TypographicRefresh scrollY={scrollY} refreshing={refreshing} />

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
            <LinearGradient
              colors={[colors.headerStart, colors.headerEnd]}
              style={styles.hero}
            >
              <View style={styles.headerRow}>
                <Logo variant="sobreColor" />
                {/*
                  Solo se ofrece publicar a quien la API deja publicar. Antes se
                  mostraba a cualquier usuario con sesion y un cliente acababa
                  en un 403 despues de rellenar el formulario entero.
                */}
                {user && puedePublicar ? (
                  <Pressable
                    onPress={() => router.push("/create-event")}
                    style={styles.heroAction}
                  >
                    <Text style={styles.heroActionText}>
                      {Glyph.plus} Publicar
                    </Text>
                  </Pressable>
                ) : null}
                {!user ? (
                  <Pressable
                    onPress={() => router.push("/login")}
                    style={styles.heroAction}
                  >
                    <Text style={styles.heroActionText}>Iniciar sesión</Text>
                  </Pressable>
                ) : null}
              </View>

              <Text style={styles.greeting}>
                Hola, {user?.name ?? "invitado"}
              </Text>
              <Text style={styles.heroTitle}>Descubre eventos en Manta</Text>

              {/*
                No es un campo de texto, es un acceso: la busqueda de verdad
                vive en «Explorar», con sus filtros de categoria, precio y
                fecha. Duplicarla aqui obligaba a mantener dos paginaciones.
              */}
              <Pressable
                style={styles.searchTrigger}
                onPress={() => openExplore()}
                accessibilityRole="search"
                accessibilityLabel="Buscar eventos"
              >
                <Text style={styles.searchTriggerText}>
                  Busca evento, ciudad o categoría
                </Text>
                <Text style={styles.searchTriggerGlyph}>{Glyph.chevron}</Text>
              </Pressable>
            </LinearGradient>

            {loading ? <LoadingState message="Cargando eventos..." /> : null}

            {error ? (
              <View style={styles.section}>
                <NetworkErrorState message={error} onRetry={load} />
              </View>
            ) : null}

            {mostrarSecciones ? (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionHeading}>
                    <Text style={styles.sectionTitle}>Explorar por género</Text>
                    <Text style={styles.sectionSubtitle}>
                      Toca para filtrar el catálogo
                    </Text>
                  </View>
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
    container: { flex: 1, backgroundColor: colors.background },
    // Deja sitio a la barra flotante para que la ultima seccion no quede
    // atrapada debajo del cristal.
    content: { paddingBottom: 120 },
    hero: {
      paddingHorizontal: Space.lg,
      paddingTop: Space.lg,
      paddingBottom: Space.xl,
      borderBottomLeftRadius: 28,
      borderBottomRightRadius: 28,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: Space.sm,
      marginBottom: Space.lg,
    },
    heroAction: {
      borderRadius: 999,
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.55)",
      paddingHorizontal: Space.md,
      paddingVertical: Space.sm - 2,
    },
    heroActionText: {
      ...Type.caption,
      color: "#FFFFFF",
      fontWeight: "700",
    },
    greeting: {
      ...Type.caption,
      color: "rgba(255,255,255,0.85)",
      letterSpacing: 1.6,
      textTransform: "uppercase",
    },
    heroTitle: {
      ...Type.display,
      color: "#FFFFFF",
      marginTop: Space.xs,
      marginBottom: Space.lg,
      letterSpacing: -0.8,
    },
    searchTrigger: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: "rgba(255,255,255,0.16)",
      borderColor: "rgba(255,255,255,0.4)",
      borderWidth: 1,
      borderRadius: 999,
      paddingHorizontal: Space.md,
      paddingVertical: Space.md - 4,
    },
    searchTriggerText: {
      ...Type.body,
      color: "rgba(255,255,255,0.92)",
    },
    searchTriggerGlyph: {
      ...Type.body,
      color: "rgba(255,255,255,0.92)",
      fontWeight: "700",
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
    sectionHeading: { flexShrink: 1, minWidth: 0 },
    sectionTitle: {
      ...Type.heading,
      color: colors.heading,
      letterSpacing: -0.4,
    },
    sectionSubtitle: {
      ...Type.caption,
      color: colors.secondaryText,
      marginTop: 2,
    },
    sectionLink: {
      ...Type.caption,
      color: colors.accentText,
      fontWeight: "800",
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
    },
  });
