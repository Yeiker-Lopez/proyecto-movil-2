import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/empty-state";
import { StackBackHeader } from "@/components/stack-back-header";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { getEvents } from "@/src/services/events-service";
import { getFavoriteIds } from "@/src/services/favorites-service";
import type { EventItem } from "@/src/types";

export function FavoritesScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const router = useRouter();
  const { user } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) {
      setEvents([]);
      setFavoriteIds([]);
      return;
    }
    const [allEvents, ids] = await Promise.all([
      getEvents(),
      getFavoriteIds(user.id),
    ]);
    setEvents(allEvents);
    setFavoriteIds(ids);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const favorites = useMemo(
    () => events.filter((event) => favoriteIds.includes(event.id)),
    [events, favoriteIds],
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <StackBackHeader title="Mis favoritos" />

        {favorites.length === 0 ? (
          <EmptyState
            title="Sin favoritos aún"
            description="Marca eventos con el corazón para encontrarlos rápido aquí."
            actionLabel="Explorar eventos"
            onAction={() => router.replace("/(tabs)")}
          />
        ) : (
          favorites.map((event) => (
            <Pressable
              key={event.id}
              style={styles.card}
              onPress={() =>
                router.push({ pathname: "/event-detail", params: { id: event.id } })
              }
            >
              <Image source={{ uri: event.image }} style={styles.image} />
              <View style={styles.info}>
                <Text style={styles.title}>{event.title}</Text>
                <Text style={styles.meta}>
                  {event.date} • {event.city}
                </Text>
                <Text style={styles.price}>
                  {event.price === 0 ? "Gratis" : `$${event.price}`}
                </Text>
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { paddingHorizontal: 20, paddingBottom: 32 },
    card: {
      flexDirection: "row",
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 10,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    image: { width: 78, height: 78, borderRadius: 12 },
    info: { flex: 1, marginLeft: 12 },
    title: { color: colors.primary, fontWeight: "800" },
    meta: { color: colors.secondaryText, fontSize: 12, marginTop: 4 },
    price: { color: colors.accent, fontWeight: "800", marginTop: 8 },
  });
