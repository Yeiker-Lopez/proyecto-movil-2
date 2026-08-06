import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  Image,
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
import { NetworkErrorState } from "@/components/network-error-state";
import { useDebouncedValue } from "@/src/hooks/useDebouncedValue";
import { useAppColors } from "@/src/context/theme-context";
import { getEvents } from "@/src/services/events-service";
import type { EventItem } from "@/src/types";
import {
  DATE_FILTERS,
  EVENT_CATEGORIES,
  matchesDateFilter,
  type DateFilter,
} from "@/src/utils/event-helpers";

const priceFilters = ["Gratis", "De pago"];

export function SearchScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const colors = useAppColors();
  const styles = getStyles(colors);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activePrice, setActivePrice] = useState<string | null>(null);
  const [activeDate, setActiveDate] = useState<DateFilter | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const debouncedQuery = useDebouncedValue(query, 300);

  const load = useCallback(async () => {
    try {
      setLoadError(null);
      setEvents(await getEvents());
    } catch {
      setLoadError(
        "No pudimos cargar los eventos. Revisa tu conexión e intenta de nuevo.",
      );
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      if (params.category) {
        setActiveCategory(String(params.category));
        setFiltersOpen(true);
      }
    }, [load, params.category]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  };

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const text =
        `${event.title} ${event.description} ${event.city} ${event.category}`.toLowerCase();
      const matchesQuery = text.includes(debouncedQuery.toLowerCase());
      const matchesCategory =
        !activeCategory || event.category === activeCategory;
      const matchesPrice =
        !activePrice ||
        (activePrice === "Gratis" ? event.price === 0 : event.price !== 0);
      const matchesDate = matchesDateFilter(event.date, activeDate);
      return matchesQuery && matchesCategory && matchesPrice && matchesDate;
    });
  }, [activeCategory, activeDate, activePrice, debouncedQuery, events]);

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
            <Text style={styles.activeFilterText}>Filtro: {activeCategory}</Text>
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
            {renderChips(EVENT_CATEGORIES.filter((c) => c !== "Otro"), activeCategory, setActiveCategory)}

            <Text style={styles.sectionTitle}>Precio</Text>
            {renderChips(priceFilters, activePrice, setActivePrice)}

            <Text style={styles.sectionTitle}>Fecha</Text>
            {renderChips(DATE_FILTERS, activeDate, setActiveDate)}
          </View>
        ) : null}

        {loadError ? (
          <NetworkErrorState message={loadError} onRetry={load} />
        ) : (
          <>
            <View style={styles.resultsBar}>
              <Text style={styles.resultsText}>
                {filteredEvents.length} resultados
              </Text>
            </View>

            {filteredEvents.length === 0 ? (
              <EmptyState
                title="No encontramos eventos"
                description="Ajusta los filtros o prueba con otras palabras clave."
                actionLabel="Limpiar filtros"
                onAction={clearFilters}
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
                  <View style={styles.resultCard}>
                    <Image
                      source={{ uri: event.image }}
                      style={styles.resultImage}
                    />
                    <View style={styles.resultInfo}>
                      <Text style={styles.resultTitle}>{event.title}</Text>
                      <Text style={styles.resultMeta}>
                        {event.category} • {event.city}
                      </Text>
                      <Text style={styles.resultMeta}>
                        {event.date} • {event.time}
                      </Text>
                      <Text style={styles.resultPrice}>
                        {event.price === 0 ? "Gratis" : `$${event.price}`}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              ))
            )}
          </>
        )}
      </ScrollView>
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
    activeFilterText: { color: colors.primary, fontWeight: "700" },
    clearChip: { color: colors.accent, fontWeight: "700" },
    filtersToggle: {
      marginHorizontal: 20,
      marginTop: 14,
      alignSelf: "flex-start",
    },
    filtersToggleText: { color: colors.accent, fontWeight: "700", fontSize: 13 },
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
      color: colors.primary,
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
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },
    chipText: { color: colors.primary, fontSize: 13 },
    chipTextSelected: { color: "#fff" },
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
    resultTitle: { color: colors.primary, fontSize: 16, fontWeight: "800" },
    resultMeta: { color: colors.secondaryText, fontSize: 12, marginTop: 4 },
    resultPrice: {
      color: colors.accent,
      fontSize: 14,
      fontWeight: "700",
      marginTop: 8,
    },
  });
