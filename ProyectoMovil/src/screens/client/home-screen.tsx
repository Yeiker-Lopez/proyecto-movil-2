import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from "react-native-reanimated";
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AuthRequiredModal } from "@/components/auth-required-modal";
import { EmptyState } from "@/components/empty-state";
import { EventGridHorizontal } from "@/components/event-grid-horizontal";
import { LoadingState } from "@/components/loading-state";
import { TypographicRefresh } from "@/components/typographic-refresh";
import { Logo } from "@/components/logo";
import { NetworkErrorState } from "@/components/network-error-state";
import { useDebouncedValue } from "@/src/hooks/useDebouncedValue";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { useToast } from "@/src/context/toast-context";
import { getValidationMessage } from "@/src/services/api-client";
import { getEventsPage } from "@/src/services/events-service";
import {
  getFavoriteIds,
  toggleFavorite,
} from "@/src/services/favorites-service";
import type { EventItem } from "@/src/types";
import { GENRE_CARDS } from "@/src/utils/event-helpers";

export function HomeScreen() {
  const router = useRouter();
  const colors = useAppColors();
  const styles = getStyles(colors);
  const { user } = useAuth();
  const { showToast } = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  // Los destacados se fijan con la primera pagina: si se recalcularan con cada
  // pagina cargada, el carrusel creceria mientras el usuario se desplaza.
  const [featuredEvents, setFeaturedEvents] = useState<EventItem[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [authPromptVisible, setAuthPromptVisible] = useState(false);
  const debouncedQuery = useDebouncedValue(query, 300);

  // Desplazamiento compartido con el indicador de recarga tipografico.
  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler((evento) => {
    scrollY.value = evento.contentOffset.y;
  });

  /** Sin sesión no hay favoritos que pedir. */
  const loadFavoriteIds = useCallback(async () => {
    if (!user) {
      return [];
    }

    return getFavoriteIds();
  }, [user]);

  const load = useCallback(async () => {
    // La búsqueda la resuelve el servidor: antes se filtraba en memoria sobre
    // los 15 primeros eventos y el resto era inalcanzable.
    const filters = { q: debouncedQuery };
    let result;
    let nextFavoriteIds;

    try {
      [result, nextFavoriteIds] = await Promise.all([
        getEventsPage(filters, 1),
        loadFavoriteIds(),
      ]);
    } catch {
      setLoadError("No pudimos cargar los eventos. Revisa tu conexión e intenta de nuevo.");
      setLoading(false);
      return;
    }

    setLoadError(null);
    setEvents(result.events);
    setFeaturedEvents(result.events.filter((event) => event.featured));
    setFavoriteIds(nextFavoriteIds);
    setPage(result.page);
    setLastPage(result.lastPage);
    setTotal(result.total);

    // Sin `finally`: el `catch` no relanza, así que esta línea se alcanza
    // siempre. Además el compilador de React no soporta `try/finally` y
    // dejaría la pantalla entera sin memoizar.
    setLoading(false);
  }, [debouncedQuery, loadFavoriteIds]);

  // Recarga al cambiar la búsqueda; `useFocusEffect` la repite al volver.
  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const loadMore = async () => {
    if (loadingMore || refreshing || page >= lastPage) {
      return;
    }

    setLoadingMore(true);
    let result;

    try {
      result = await getEventsPage({ q: debouncedQuery }, page + 1);
    } catch {
      setLoadingMore(false);
      return;
    }

    // Se descartan los repetidos: entre dos peticiones puede publicarse un
    // evento y desplazar la ventana de paginacion.
    setEvents((current) => {
      const vistos = new Set(current.map((event) => event.id));
      return [...current, ...result.events.filter((e) => !vistos.has(e.id))];
    });
    setPage(result.page);
    setLastPage(result.lastPage);
    setTotal(result.total);
    setLoadingMore(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleOpenLogin = () => {
    router.push('/login');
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

    // El `try` envuelve solo la llamada que puede fallar.
    try {
      await toggleFavorite(eventId, eraFavorito);
    } catch (error) {
      setFavoriteIds((current) =>
        eraFavorito
          ? [...current, eventId]
          : current.filter((id) => id !== eventId),
      );
      showToast(
        getValidationMessage(error, "No se pudo actualizar tus favoritos."),
        "error",
      );
      return;
    }

    showToast(
      eraFavorito ? "Eliminado de favoritos." : "Agregado a favoritos.",
      "success",
    );
  };

  const openCategorySearch = (category: string) => {
    router.push({
      pathname: "/(tabs)/search",
      params: { category },
    });
  };

  const renderEvent = ({ item }: { item: EventItem }) => (
    <View style={styles.listRow}>
      <Pressable
        onPress={() =>
          router.push({
            pathname: "/event-detail",
            params: { id: item.id },
          })
        }
      >
        <EventListItem
          event={item}
          styles={styles}
          isFavorite={favoriteIds.includes(item.id)}
          onToggleFavorite={() => handleToggleFavorite(item.id)}
        />
      </Pressable>
    </View>
  );

  // Mientras se carga o si la peticion fallo, la lista va vacia: el aviso
  // correspondiente vive en la cabecera.
  const showContent = !loading && !loadError;
  // Lo decide la API, no el rol: un organizador pendiente de revision todavia
  // no puede publicar y no debe ver el boton.
  const puedePublicar = user?.canPublish ?? false;

  return (
    <SafeAreaView style={styles.container}>
      {/* Va detras de la lista: se descubre al separar el contenido del borde. */}
      <TypographicRefresh scrollY={scrollY} refreshing={refreshing} />

      <Animated.FlatList
        contentContainerStyle={styles.content}
        data={showContent ? events : []}
        initialNumToRender={8}
        keyExtractor={(item) => item.id}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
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
        renderItem={renderEvent}
        showsVerticalScrollIndicator={false}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator
              color={colors.primaryStrong}
              style={styles.footerLoader}
            />
          ) : null
        }
        ListEmptyComponent={
          showContent ? (
            <View style={styles.listRow}>
              <EmptyState
                title="Sin resultados"
                description="Prueba otra búsqueda o explora por género."
                actionLabel="Ver todos"
                onAction={() => setQuery("")}
              />
            </View>
          ) : null
        }
        ListHeaderComponent={
          // Elemento, no componente: pasar una funcion aqui remontaria la
          // cabecera en cada render y el buscador perderia el foco al teclear.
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
                    style={styles.publishButton}
                  >
                    <Text style={styles.publishButtonText}>+ Publicar</Text>
                  </Pressable>
                ) : null}
                {!user ? (
                  <Pressable onPress={handleOpenLogin} style={styles.loginButton}>
                    <Text style={styles.loginButtonText}>Iniciar sesión</Text>
                  </Pressable>
                ) : null}
              </View>

              <Text style={styles.greeting}>
                Hola, {user?.name ?? "Cliente"}
              </Text>
              <Text style={styles.heroTitle}>Descubre eventos en Manta</Text>
              <Text style={styles.heroDescription}>
                Vive experiencias únicas con una app clara, cálida y fácil de usar.
              </Text>
              <TextInput
                autoCapitalize="none"
                autoCorrect={false}
                onChangeText={setQuery}
                placeholder="Busca evento, ciudad o categoría"
                placeholderTextColor={colors.secondaryText}
                style={styles.searchInput}
                value={query}
              />
            </LinearGradient>

            {loading ? <LoadingState message="Cargando eventos..." /> : null}

            {loadError ? (
              <View style={styles.section}>
                <NetworkErrorState message={loadError} onRetry={load} />
              </View>
            ) : null}

            {showContent ? (
              <>
                <View style={styles.sectionBleed}>
                  <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                      <Text style={styles.sectionTitle}>Eventos destacados</Text>
                      <Text style={styles.sectionHint}>
                        {featuredEvents.length} seleccionados
                      </Text>
                    </View>
                  </View>

                  {/*
                    Cuadricula horizontal: cada columna apila tres tarjetas y el
                    desplazamiento se ajusta a la columna. Convive con la lista
                    vertical de abajo, que es la que pagina el catalogo completo.
                  */}
                  <EventGridHorizontal
                    events={featuredEvents}
                    savedIds={favoriteIds}
                    onPressEvent={(event) =>
                      router.push({
                        pathname: "/event-detail",
                        params: { id: event.id },
                      })
                    }
                    onToggleSave={(event) => handleToggleFavorite(event.id)}
                  />
                </View>

                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Explorar por género</Text>
                    <Text style={styles.sectionHint}>Toca para ver eventos</Text>
                  </View>

                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {GENRE_CARDS.map((genre) => (
                      <Pressable
                        key={genre.category}
                        style={styles.genreCard}
                        onPress={() => openCategorySearch(genre.category)}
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

                <View style={styles.listHeaderSection}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Últimos eventos</Text>
                    <Text style={styles.sectionHint}>
                      {total} próximos
                    </Text>
                  </View>
                </View>
              </>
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

// `EventCard` se retiro al sustituir el carrusel por `EventGridHorizontal`,
// que trae su propia tarjeta en `components/event-card-horizontal.tsx`.

function EventListItem({
  event,
  styles,
  isFavorite,
  onToggleFavorite,
}: {
  event: EventItem;
  styles: ReturnType<typeof getStyles>;
  isFavorite: boolean;
  onToggleFavorite: () => void;
}) {
  return (
    <View style={styles.listItem}>
      <Image source={{ uri: event.image }} style={styles.listImage} />
      <View style={styles.listInfo}>
        <Text style={styles.listTitle}>{event.title}</Text>
        <Text style={styles.listMeta}>
          {event.category} • {event.city}
        </Text>
        <Text style={styles.listMeta}>{event.time}</Text>
        <View style={styles.priceRow}>
          <Text style={styles.listPrice}>
            {event.price === 0 ? "Gratis" : `$${event.price}`}
          </Text>
          <Pressable onPress={onToggleFavorite} hitSlop={8}>
            <Text style={styles.favoriteText}>{isFavorite ? "♥" : "♡"}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const getStyles = (colors: typeof import("@/constants/theme").AppThemeColors.light) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      paddingBottom: 100,
    },
    hero: {
      paddingHorizontal: 20,
      paddingTop: 20,
      paddingBottom: 28,
      borderBottomLeftRadius: 28,
      borderBottomRightRadius: 28,
    },
    greeting: {
      color: "#fff",
      fontSize: 16,
      marginBottom: 4,
    },
    headerRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      width: "100%",
      marginBottom: 8,
      flexWrap: "wrap",
      gap: 10,
    },
    loginButton: {
      backgroundColor: "rgba(255,255,255,0.12)",
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 999,
    },
    loginButtonText: {
      color: "#fff",
      fontWeight: "700",
    },
    publishButton: {
      backgroundColor: colors.accent,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 999,
    },
    publishButtonText: {
      color: "#fff",
      fontWeight: "700",
      fontSize: 13,
    },
    heroTitle: {
      color: "#fff",
      fontSize: 22,
      fontWeight: "800",
      marginBottom: 6,
      maxWidth: "100%",
    },
    heroDescription: {
      color: "#fff",
      fontSize: 14,
      marginBottom: 18,
      lineHeight: 20,
      opacity: 0.9,
      maxWidth: "100%",
    },
    searchInput: {
      backgroundColor: colors.inputBackground,
      borderColor: colors.border,
      borderRadius: 999,
      borderWidth: 1,
      color: colors.text,
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    section: {
      paddingHorizontal: 20,
      paddingTop: 20,
      paddingBottom: 4,
    },
    // Cabecera de la lista virtualizada: sin `paddingBottom` porque las filas
    // van justo despues y `sectionHeader` ya aporta su propio margen.
    listHeaderSection: {
      paddingHorizontal: 20,
      paddingTop: 20,
    },
    // La cuadricula horizontal lleva su propio margen lateral para poder
    // sangrar hasta el borde de la pantalla al desplazarse.
    sectionBleed: {
      paddingBottom: 4,
    },
    // El margen lateral que antes daba `section` a las filas, ahora que cada
    // una es un elemento suelto del FlatList.
    listRow: {
      paddingHorizontal: 20,
    },
    footerLoader: {
      marginVertical: 20,
    },
    sectionHeader: {
      alignItems: "flex-start",
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 12,
      flexWrap: "wrap",
      gap: 8,
    },
    sectionTitle: {
      color: colors.heading,
      fontSize: 18,
      fontWeight: "700",
      flexShrink: 1,
      minWidth: 0,
    },
    sectionHint: {
      color: colors.secondaryText,
      fontSize: 12,
    },
    horizontalList: {
      marginBottom: 4,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 18,
      marginRight: 14,
      overflow: "hidden",
      width: 240,
      minWidth: 220,
      maxWidth: 240,
      shadowColor: colors.cardShadow,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
      elevation: 4,
    },
    cardImage: {
      height: 120,
      width: "100%",
    },
    cardContent: {
      padding: 12,
    },
    cardTitle: {
      color: colors.heading,
      fontSize: 15,
      fontWeight: "700",
      marginBottom: 4,
    },
    cardMeta: {
      color: colors.secondaryText,
      fontSize: 12,
      marginBottom: 8,
    },
    priceRow: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
    },
    priceText: {
      color: colors.accentText,
      fontSize: 13,
      fontWeight: "700",
    },
    favoriteText: {
      color: colors.accentText,
      fontSize: 18,
    },
    genreCard: {
      marginRight: 12,
      width: 130,
    },
    genreImage: {
      height: 150,
      justifyContent: "flex-end",
    },
    genreImageRadius: {
      borderRadius: 16,
    },
    genreOverlay: {
      backgroundColor: "rgba(0,0,0,0.35)",
      borderBottomLeftRadius: 16,
      borderBottomRightRadius: 16,
      padding: 10,
    },
    genreLabel: {
      color: "#fff",
      fontSize: 14,
      fontWeight: "800",
    },
    listItem: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 16,
      flexDirection: "row",
      marginBottom: 12,
      overflow: "hidden",
      padding: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },
    listImage: {
      borderRadius: 12,
      height: 78,
      width: 78,
    },
    listInfo: {
      flex: 1,
      marginLeft: 12,
      minWidth: 0,
    },
    listTitle: {
      color: colors.heading,
      fontSize: 15,
      fontWeight: "700",
      marginBottom: 2,
    },
    listMeta: {
      color: colors.secondaryText,
      fontSize: 12,
      marginBottom: 2,
    },
    listPrice: {
      color: colors.accentText,
      fontSize: 13,
      fontWeight: "700",
      marginTop: 4,
    },
  });
