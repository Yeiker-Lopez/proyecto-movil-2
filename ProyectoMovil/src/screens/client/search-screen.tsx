import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/empty-state";
import { NetworkErrorState } from "@/components/network-error-state";
import { useDebouncedValue } from "@/src/hooks/useDebouncedValue";
import { useAppColors } from "@/src/context/theme-context";
import { getEventsPage, type EventFilters } from "@/src/services/events-service";
import type { EventItem } from "@/src/types";
import {
  DATE_FILTERS,
  EVENT_CATEGORIES,
  PRICE_FILTERS,
  dateFilterToParam,
  paramToDateFilter,
  paramToPriceFilter,
  priceFilterToParam,
  type DateFilter,
  type PriceFilter,
} from "@/src/utils/event-helpers";

export function SearchScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    category?: string;
    precio?: string;
    fecha?: string;
  }>();
  const colors = useAppColors();
  const styles = getStyles(colors);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activePrice, setActivePrice] = useState<PriceFilter | null>(null);
  const [activeDate, setActiveDate] = useState<DateFilter | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const debouncedQuery = useDebouncedValue(query, 300);

  // El servidor resuelve los cuatro filtros; antes se descargaba una pagina y
  // se filtraba en memoria, de modo que los resultados que caian fuera de esos
  // 15 primeros eventos no existian para el usuario.
  const filters: EventFilters = {
    q: debouncedQuery,
    categoria: activeCategory ?? undefined,
    precio: priceFilterToParam(activePrice),
    fecha: dateFilterToParam(activeDate),
  };
  // Se serializa para poder compararlo por valor en las dependencias del efecto.
  const filtersKey = JSON.stringify(filters);

  const loadFirstPage = useCallback(async () => {
    let result;

    try {
      result = await getEventsPage(JSON.parse(filtersKey) as EventFilters, 1);
    } catch {
      setLoadError(
        "No pudimos cargar los eventos. Revisa tu conexión e intenta de nuevo.",
      );
      return;
    }

    setLoadError(null);
    setEvents(result.events);
    setPage(result.page);
    setLastPage(result.lastPage);
    setTotal(result.total);
  }, [filtersKey]);

  // Cada cambio de filtro reinicia el listado desde la primera pagina.
  useEffect(() => {
    loadFirstPage();
  }, [loadFirstPage]);

  // Las secciones de la portada abren esta pantalla con su filtro ya puesto,
  // de modo que «Ver todos» continua exactamente el criterio que el usuario
  // venia mirando en lugar de devolverle un listado sin filtrar.
  useFocusEffect(
    useCallback(() => {
      const categoria = params.category ? String(params.category) : null;
      const precio = paramToPriceFilter(params.precio);
      const fecha = paramToDateFilter(params.fecha);

      if (!categoria && !precio && !fecha) {
        return;
      }

      if (categoria) {
        setActiveCategory(categoria);
      }
      if (precio) {
        setActivePrice(precio);
      }
      if (fecha) {
        setActiveDate(fecha);
      }

      setFiltersOpen(true);
    }, [params.category, params.precio, params.fecha]),
  );

  const loadMore = async () => {
    if (loadingMore || refreshing || page >= lastPage) {
      return;
    }

    setLoadingMore(true);
    let result;

    try {
      result = await getEventsPage(
        JSON.parse(filtersKey) as EventFilters,
        page + 1,
      );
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
    await loadFirstPage();
    setRefreshing(false);
  };

  const filteredEvents = events;

  const clearFilters = () => {
    setQuery("");
    setActiveCategory(null);
    setActivePrice(null);
    setActiveDate(null);
  };

  const renderChips = <T extends string>(
    items: readonly T[],
    active: T | null,
    onSelect: (value: T | null) => void,
  ) => (
    <View style={styles.chipsRow}>
      <Pressable
        onPress={() => onSelect(null)}
        style={[styles.chip, !active && styles.chipSelected]}
      >
        <Text style={[styles.chipText, !active && styles.chipTextSelected]}>
          Todos
        </Text>
      </Pressable>
      {items.map((item) => {
        const selected = active === item;
        return (
          <Pressable
            key={item}
            onPress={() => onSelect(selected ? null : item)}
            style={[styles.chip, selected && styles.chipSelected]}
          >
            <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
              {item}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  const renderEvent = ({ item }: { item: EventItem }) => (
    <Pressable
      onPress={() =>
        router.push({
          pathname: "/event-detail",
          params: { id: item.id },
        })
      }
    >
      <View style={styles.resultCard}>
        <Image source={{ uri: item.image }} style={styles.resultImage} />
        <View style={styles.resultInfo}>
          <Text style={styles.resultTitle}>{item.title}</Text>
          <Text style={styles.resultMeta}>
            {item.category} • {item.city}
          </Text>
          <Text style={styles.resultMeta}>
            {item.date} • {item.time}
          </Text>
          <Text style={styles.resultPrice}>
            {item.price === 0 ? "Gratis" : `$${item.price}`}
          </Text>
        </View>
      </View>
    </Pressable>
  );

  // Si la peticion fallo, la lista va vacia y el aviso vive en la cabecera.
  const hasResults = !loadError;

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        contentContainerStyle={styles.content}
        data={hasResults ? filteredEvents : []}
        initialNumToRender={8}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        renderItem={renderEvent}
        showsVerticalScrollIndicator={false}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          hasResults ? (
            <EmptyState
              title="No encontramos eventos"
              description="Ajusta los filtros o prueba con otras palabras clave."
              actionLabel="Limpiar filtros"
              onAction={clearFilters}
            />
          ) : null
        }
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator
              color={colors.primaryStrong}
              style={styles.footerLoader}
            />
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
              <Text style={styles.heroTitle}>Busca eventos</Text>
              <Text style={styles.heroSubtitle}>
                Filtra por categoría, precio y fecha en Manta.
              </Text>
              <TextInput
                autoCapitalize="none"
                autoCorrect={false}
                onChangeText={setQuery}
                placeholder="Nombre, ciudad o descripción"
                placeholderTextColor={colors.secondaryText}
                style={styles.input}
                value={query}
              />
            </LinearGradient>

            {activeCategory ? (
              <View style={styles.activeFilterRow}>
                <Text style={styles.activeFilterText}>
                  Filtro: {activeCategory}
                </Text>
                <Pressable onPress={() => setActiveCategory(null)}>
                  <Text style={styles.clearChip}>✕ Quitar</Text>
                </Pressable>
              </View>
            ) : null}

            <Pressable
              style={styles.filtersToggle}
              onPress={() => setFiltersOpen((open) => !open)}
            >
              <Text style={styles.filtersToggleText}>
                {filtersOpen ? "Ocultar filtros ▲" : "Mostrar filtros ▼"}
              </Text>
            </Pressable>

            {filtersOpen ? (
              <View style={styles.filtersBox}>
                <Text style={styles.sectionTitle}>Categorías</Text>
                {renderChips(
                  EVENT_CATEGORIES.filter((c) => c !== "Otro"),
                  activeCategory,
                  setActiveCategory,
                )}

                <Text style={styles.sectionTitle}>Precio</Text>
                {renderChips(PRICE_FILTERS, activePrice, setActivePrice)}

                <Text style={styles.sectionTitle}>Fecha</Text>
                {renderChips(DATE_FILTERS, activeDate, setActiveDate)}
              </View>
            ) : null}

            {loadError ? (
              <NetworkErrorState message={loadError} onRetry={loadFirstPage} />
            ) : (
              <View style={styles.resultsBar}>
                {/* El total lo da el servidor, no la longitud de lo cargado. */}
                <Text style={styles.resultsText}>
                  {total} {total === 1 ? "resultado" : "resultados"}
                  {filteredEvents.length < total
                    ? ` · mostrando ${filteredEvents.length}`
                    : ""}
                </Text>
              </View>
            )}
          </View>
        }
      />
    </SafeAreaView>
  );
}

const getStyles = (colors: typeof import("@/constants/theme").AppThemeColors.light) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { paddingBottom: 100 },
    hero: {
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 24,
      borderBottomLeftRadius: 24,
      borderBottomRightRadius: 24,
    },
    heroTitle: { color: "#fff", fontSize: 26, fontWeight: "900" },
    heroSubtitle: {
      color: "#fff",
      fontSize: 14,
      marginTop: 6,
      marginBottom: 16,
      opacity: 0.92,
    },
    input: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: 999,
      borderWidth: 1,
      paddingHorizontal: 16,
      paddingVertical: 12,
      color: colors.text,
    },
    activeFilterRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginHorizontal: 20,
      marginTop: 16,
      backgroundColor: colors.surface,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },
    activeFilterText: { color: colors.heading, fontWeight: "700" },
    clearChip: { color: colors.primaryStrong, fontWeight: "700" },
    filtersToggle: {
      marginHorizontal: 20,
      marginTop: 14,
      alignSelf: "flex-start",
    },
    filtersToggleText: { color: colors.primaryStrong, fontWeight: "700", fontSize: 13 },
    filtersBox: {
      marginHorizontal: 20,
      marginTop: 8,
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    sectionTitle: {
      color: colors.heading,
      fontSize: 15,
      fontWeight: "700",
      marginBottom: 8,
      marginTop: 8,
    },
    chipsRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      marginBottom: 4,
      marginHorizontal: -4,
    },
    chip: {
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderRadius: 999,
      borderWidth: 1,
      margin: 4,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    chipSelected: {
      backgroundColor: colors.primaryStrong,
      borderColor: colors.primaryStrong,
    },
    chipText: { color: colors.heading, fontSize: 13 },
    chipTextSelected: { color: "#fff" },
    footerLoader: { marginVertical: 20 },
    resultsBar: { marginHorizontal: 20, marginBottom: 12, marginTop: 16 },
    resultsText: { color: colors.secondaryText, fontSize: 13, fontWeight: "600" },
    resultCard: {
      flexDirection: "row",
      backgroundColor: colors.surface,
      borderRadius: 18,
      marginHorizontal: 20,
      marginBottom: 12,
      padding: 10,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: colors.cardShadow,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.08,
      shadowRadius: 12,
      elevation: 3,
    },
    resultImage: { width: 82, height: 82, borderRadius: 14 },
    resultInfo: { flex: 1, marginLeft: 12, justifyContent: "center" },
    resultTitle: { color: colors.heading, fontSize: 16, fontWeight: "800" },
    resultMeta: { color: colors.secondaryText, fontSize: 12, marginTop: 4 },
    resultPrice: {
      color: colors.accentText,
      fontSize: 14,
      fontWeight: "700",
      marginTop: 8,
    },
  });
