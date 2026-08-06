import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  Image,
  ImageBackground,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { EmptyState } from "@/components/empty-state";
import { LoadingState } from "@/components/loading-state";
import { Logo } from "@/components/logo";
import { NetworkErrorState } from "@/components/network-error-state";
import { useDebouncedValue } from "@/src/hooks/useDebouncedValue";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { useToast } from "@/src/context/toast-context";
import { getValidationMessage } from "@/src/services/api-client";
import { getEvents } from "@/src/services/events-service";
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
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const debouncedQuery = useDebouncedValue(query, 300);

  /** Sin sesión no hay favoritos que pedir. */
  const loadFavoriteIds = useCallback(async () => {
    if (!user) {
      return [];
    }

    return getFavoriteIds();
  }, [user]);

  const load = useCallback(async () => {
    try {
      setLoadError(null);

      const [nextEvents, nextFavoriteIds] = await Promise.all([
        getEvents(),
        loadFavoriteIds(),
      ]);

      setEvents(nextEvents);
      setFavoriteIds(nextFavoriteIds);
    } catch {
      setLoadError("No pudimos cargar los eventos. Revisa tu conexión e intenta de nuevo.");
    }

    // Sin `finally`: el `catch` no relanza, así que esta línea se alcanza
    // siempre. Además el compilador de React no soporta `try/finally` y
    // dejaría la pantalla entera sin memoizar.
    setLoading(false);
  }, [loadFavoriteIds]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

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
      showToast("Inicia sesión para guardar favoritos.", "info");
      router.push("/login");
      return;
    }
    // El `try` envuelve solo la llamada que puede fallar.
    let isNowFavorite: boolean;

    try {
      isNowFavorite = await toggleFavorite(eventId);
    } catch (error) {
      showToast(
        getValidationMessage(error, "No se pudo actualizar tus favoritos."),
        "error",
      );
      return;
    }

    setFavoriteIds((current) =>
      isNowFavorite
        ? [...current, eventId]
        : current.filter((id) => id !== eventId),
    );
    showToast(
      isNowFavorite ? "Agregado a favoritos." : "Eliminado de favoritos.",
      "success",
    );
  };

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const matchesQuery = `${event.title} ${event.description} ${event.city} ${event.category}`
        .toLowerCase()
        .includes(debouncedQuery.toLowerCase());
      return matchesQuery;
    });
  }, [debouncedQuery, events]);

  const openCategorySearch = (category: string) => {
    router.push({
      pathname: "/(tabs)/search",
      params: { category },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <LinearGradient
          colors={[colors.headerStart, colors.headerEnd]}
          style={styles.hero}
        >
          <View style={styles.headerRow}>
            <Logo />
            {user ? (
              <Pressable
                onPress={() => router.push("/create-event")}
                style={styles.publishButton}
              >
                <Text style={styles.publishButtonText}>+ Publicar</Text>
              </Pressable>
            ) : (
              <Pressable onPress={handleOpenLogin} style={styles.loginButton}>
                <Text style={styles.loginButtonText}>Iniciar sesión</Text>
              </Pressable>
            )}
          </View>

          <Text style={styles.greeting}>
            Hola, {user?.name ?? "Cliente"} 👋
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

        {loading ? (
          <LoadingState message="Cargando eventos..." />
        ) : loadError ? (
          <View style={styles.section}>
            <NetworkErrorState message={loadError} onRetry={load} />
          </View>
        ) : null}

        {!loading && !loadError ? (
        <>
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Eventos populares 🔥</Text>
            <Text style={styles.sectionHint}>Destacados</Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.horizontalList}
          >
            {filteredEvents
              .filter((event) => event.featured)
              .map((event) => (
                <Pressable
                  key={event.id}
                  onPress={() =>
                    router.push({
                      pathname: "/event-detail",
                      params: { id: event.id },
                    })
                  }
                >
                  <EventCard
                    event={event}
                    styles={styles}
                    isFavorite={favoriteIds.includes(event.id)}
                    onToggleFavorite={() => handleToggleFavorite(event.id)}
                  />
                </Pressable>
              ))}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Explorar por género ✦</Text>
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

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Últimos eventos</Text>
            <Text style={styles.sectionHint}>
              {filteredEvents.length} próximos
            </Text>
          </View>

          {filteredEvents.length === 0 ? (
            <EmptyState
              title="Sin resultados"
              description="Prueba otra búsqueda o explora por género."
              actionLabel="Ver todos"
              onAction={() => setQuery("")}
            />
          ) : (
            filteredEvents.map((event) => (
              <Pressable
                key={event.id}
                onPress={() =>
                  router.push({
                    pathname: "/event-detail",
                    params: { id: event.id },
                  })
                }
              >
                <EventListItem
                  event={event}
                  styles={styles}
                  isFavorite={favoriteIds.includes(event.id)}
                  onToggleFavorite={() => handleToggleFavorite(event.id)}
                />
              </Pressable>
            ))
          )}
        </View>
        </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function EventCard({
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
    <View style={styles.card}>
      <Image source={{ uri: event.image }} style={styles.cardImage} />
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle}>{event.title}</Text>
        <Text style={styles.cardMeta}>
          {event.date} • {event.city}
        </Text>
        <View style={styles.priceRow}>
          <Text style={styles.priceText}>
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
    sectionHeader: {
      alignItems: "flex-start",
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 12,
      flexWrap: "wrap",
      gap: 8,
    },
    sectionTitle: {
      color: colors.primary,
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
      color: colors.primary,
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
      color: colors.accent,
      fontSize: 13,
      fontWeight: "700",
    },
    favoriteText: {
      color: colors.accent,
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
      color: colors.primary,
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
      color: colors.accent,
      fontSize: 13,
      fontWeight: "700",
      marginTop: 4,
    },
  });
