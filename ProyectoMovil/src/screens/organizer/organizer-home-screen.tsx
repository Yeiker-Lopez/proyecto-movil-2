import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { OrganizerHeroHeader } from "@/components/organizer-hero-header";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { getEventsByOrganizer } from "@/src/services/events-service";
import { getSoldCountForEvent } from "@/src/services/organizer-service";
import { getOrganizerTickets } from "@/src/services/tickets-service";
import type { EventItem } from "@/src/types";

const categories = ["Música", "Arte", "Deporte", "Gastronomía", "Educación"];

export function OrganizerHomeScreen() {
  const router = useRouter();
  const colors = useAppColors();
  const styles = getStyles(colors);
  const { user } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [soldMap, setSoldMap] = useState<Record<string, number>>({});
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!user) {
        return;
      }
      (async () => {
        const [organizerEvents, tickets] = await Promise.all([
          getEventsByOrganizer(user.id),
          getOrganizerTickets(user.id),
        ]);
        setEvents(organizerEvents);
        const map: Record<string, number> = {};
        organizerEvents.forEach((event) => {
          map[event.id] = getSoldCountForEvent(event.id, tickets);
        });
        setSoldMap(map);
      })();
    }, [user]),
  );

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const matchesQuery = `${event.title} ${event.description} ${event.city}`
        .toLowerCase()
        .includes(query.toLowerCase());
      const matchesCategory =
        !activeCategory || event.category === activeCategory;
      return matchesQuery && matchesCategory;
    });
  }, [activeCategory, events, query]);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <OrganizerHeroHeader
          greeting={`Hola, ${user?.name ?? "Organizador"} 👋`}
          title="Tus eventos en Manta"
          description="Publica, gestiona y da seguimiento a tus eventos locales."
        >
          <TextInput
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={setQuery}
            placeholder="Busca entre tus eventos"
            placeholderTextColor={colors.inputBackground}
            style={styles.searchInput}
            value={query}
          />
        </OrganizerHeroHeader>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Eventos activos 🔥</Text>
            <Text style={styles.sectionHint}>{filteredEvents.length} total</Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {filteredEvents.slice(0, 5).map((event) => (
              <Pressable
                key={event.id}
                onPress={() =>
                  router.push({
                    pathname: "/organizer/edit-event",
                    params: { id: event.id },
                  })
                }
              >
                <View style={styles.card}>
                  <Image source={{ uri: event.image }} style={styles.cardImage} />
                  <View style={styles.cardContent}>
                    <Text style={styles.cardTitle} numberOfLines={2}>
                      {event.title}
                    </Text>
                    <Text style={styles.cardMeta}>
                      {event.date} • {soldMap[event.id] ?? 0} vendidos
                    </Text>
                    <Text style={styles.priceText}>
                      {event.price === 0 ? "Gratis" : `$${event.price}`}
                    </Text>
                  </View>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Categorías ✦</Text>
            <Text style={styles.sectionHint}>Filtra por interés</Text>
          </View>
          <View style={styles.chipsRow}>
            {categories.map((category) => {
              const selected = activeCategory === category;
              return (
                <Pressable
                  key={category}
                  onPress={() => setActiveCategory(selected ? null : category)}
                  style={[styles.chip, selected && styles.chipSelected]}
                >
                  <Text
                    style={[styles.chipText, selected && styles.chipTextSelected]}
                  >
                    {category}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Mis publicaciones</Text>
            <Text style={styles.sectionHint}>
              {filteredEvents.length} resultados
            </Text>
          </View>

          {filteredEvents.map((event) => (
            <Pressable
              key={event.id}
              style={styles.listItem}
              onPress={() =>
                router.push({
                  pathname: "/organizer/attendees",
                  params: { id: event.id, title: event.title },
                })
              }
            >
              <Image source={{ uri: event.image }} style={styles.listImage} />
              <View style={styles.listInfo}>
                <Text style={styles.listTitle}>{event.title}</Text>
                <Text style={styles.listMeta}>
                  {event.category} • {event.city}
                </Text>
                <Text style={styles.listMeta}>
                  {soldMap[event.id] ?? 0}/{event.capacity} vendidos
                </Text>
                <Text style={styles.listPrice}>
                  {event.price === 0 ? "Gratis" : `$${event.price}`}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { paddingBottom: 100 },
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
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 12,
    },
    sectionTitle: {
      color: colors.primary,
      fontSize: 18,
      fontWeight: "700",
    },
    sectionHint: {
      color: colors.secondaryText,
      fontSize: 12,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 18,
      marginRight: 14,
      overflow: "hidden",
      width: 240,
      shadowColor: colors.cardShadow,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
      elevation: 4,
    },
    cardImage: { height: 120, width: "100%" },
    cardContent: { padding: 12 },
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
    priceText: {
      color: colors.accent,
      fontSize: 13,
      fontWeight: "700",
    },
    chipsRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      marginHorizontal: -4,
    },
    chip: {
      backgroundColor: colors.surface,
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
    listItem: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 16,
      flexDirection: "row",
      marginBottom: 12,
      overflow: "hidden",
      padding: 10,
    },
    listImage: { borderRadius: 12, height: 78, width: 78 },
    listInfo: { flex: 1, marginLeft: 12 },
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
