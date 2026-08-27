import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  FlatList,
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
import { OrganizerStatusBanner } from "@/components/organizer-status-banner";
import { PhotoBand, useBandaAltura } from "@/components/photo-band";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { getAllMyEvents } from "@/src/services/events-service";
import { getSalesByEvent } from "@/src/services/organizer-service";
import type { EventItem } from "@/src/types";
import { Fuente } from "@/constants/theme";

const categories = ["Música", "Arte", "Deporte", "Gastronomía", "Educación"];

export function OrganizerHomeScreen() {
  // La cabecera arranca donde la banda ya se fundio con el fondo.
  const alturaBanda = useBandaAltura("organizador");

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
        // Dos peticiones fijas: antes era una por cada evento del organizador.
        const [organizerEvents, ventas] = await Promise.all([
          getAllMyEvents(),
          getSalesByEvent(),
        ]);
        setEvents(organizerEvents);
        setSoldMap(ventas);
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

  const renderEvent = ({ item }: { item: EventItem }) => (
    <View style={styles.listRow}>
      <Pressable
        style={styles.listItem}
        onPress={() =>
          router.push({
            pathname: "/organizer/attendees",
            params: { id: item.id, title: item.title },
          })
        }
      >
        <Image source={{ uri: item.image }} style={styles.listImage} />
        <View style={styles.listInfo}>
          <Text style={styles.listTitle}>{item.title}</Text>
          <Text style={styles.listMeta}>
            {item.category} • {item.city}
          </Text>
          <Text style={styles.listMeta}>
            {soldMap[item.id] ?? 0}/{item.capacity} vendidos
          </Text>
          <Text style={styles.listPrice}>
            {item.price === 0 ? "Gratis" : `$${item.price}`}
          </Text>
        </View>
      </Pressable>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      {/* La fotografia marca donde estas, no por donde pasas. */}
      <PhotoBand variante="organizador" />

      <FlatList
        contentContainerStyle={[styles.content, { paddingTop: alturaBanda }]}
        data={filteredEvents}
        initialNumToRender={8}
        keyExtractor={(item) => item.id}
        renderItem={renderEvent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          // Elemento, no componente: si no, el buscador de la cabecera pierde
          // el foco al teclear porque se remonta en cada render.
          <View>
            <OrganizerHeroHeader
              greeting={`Hola, ${user?.name ?? "Organizador"}`}
              title="Tus eventos en Manta"
              description="Publica, gestiona y da seguimiento a tus eventos locales."
            >
              <TextInput
                autoCapitalize="none"
                autoCorrect={false}
                onChangeText={setQuery}
                placeholder="Busca entre tus eventos"
                placeholderTextColor={colors.secondaryText}
                style={styles.searchInput}
                value={query}
              />
            </OrganizerHeroHeader>

            <OrganizerStatusBanner />

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Eventos activos</Text>
                <Text style={styles.sectionHint}>
                  {filteredEvents.length} total
                </Text>
              </View>

              {/* Carrusel horizontal: no compite con la lista vertical. */}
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
                      <Image
                        source={{ uri: event.image }}
                        style={styles.cardImage}
                      />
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
                <Text style={styles.sectionTitle}>Categorías</Text>
                <Text style={styles.sectionHint}>Filtra por interés</Text>
              </View>
              <View style={styles.chipsRow}>
                {categories.map((category) => {
                  const selected = activeCategory === category;
                  return (
                    <Pressable
                      key={category}
                      onPress={() =>
                        setActiveCategory(selected ? null : category)
                      }
                      style={[styles.chip, selected && styles.chipSelected]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          selected && styles.chipTextSelected,
                        ]}
                      >
                        {category}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.listHeaderSection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Mis publicaciones</Text>
                <Text style={styles.sectionHint}>
                  {filteredEvents.length} resultados
                </Text>
              </View>
            </View>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: "transparent" },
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
    // Cabecera de la lista virtualizada: sin `paddingBottom`, porque las filas
    // van justo despues y `sectionHeader` ya aporta su propio margen.
    listHeaderSection: {
      paddingHorizontal: 20,
      paddingTop: 20,
    },
    // El margen lateral que antes daba `section` a las filas.
    listRow: {
      paddingHorizontal: 20,
    },
    sectionHeader: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 12,
    },
    sectionTitle: {
      color: colors.heading,
      fontSize: 18,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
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
      color: colors.heading,
      fontSize: 15,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
      marginBottom: 4,
    },
    cardMeta: {
      color: colors.secondaryText,
      fontSize: 12,
      marginBottom: 8,
    },
    priceText: {
      color: colors.accentText,
      fontSize: 13,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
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
      backgroundColor: colors.primaryStrong,
      borderColor: colors.primaryStrong,
    },
    chipText: { color: colors.heading, fontSize: 13 },
    chipTextSelected: { color: colors.onPrimaryStrong },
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
      color: colors.heading,
      fontSize: 15,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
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
      fontFamily: Fuente.negrita,
      marginTop: 4,
    },
  });
