import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/empty-state";
import { StackBackHeader } from "@/components/stack-back-header";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { getFavoriteEvents } from "@/src/services/favorites-service";
import type { EventItem } from "@/src/types";
import { Fuente } from "@/constants/theme";

export function FavoritesScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const router = useRouter();
  const { user } = useAuth();
  const [favorites, setFavorites] = useState<EventItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) {
      setFavorites([]);
      return;
    }

    try {
      setFavorites(await getFavoriteEvents());
    } catch {
      setFavorites([]);
    }
  }, [user]);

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

  const renderFavorite = ({ item }: { item: EventItem }) => (
    <Pressable
      style={styles.card}
      onPress={() =>
        router.push({ pathname: "/event-detail", params: { id: item.id } })
      }
    >
      <Image source={{ uri: item.image }} style={styles.image} />
      <View style={styles.info}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.meta}>
          {item.date} • {item.city}
        </Text>
        <Text style={styles.price}>
          {item.price === 0 ? "Gratis" : `$${item.price}`}
        </Text>
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <FlatList
        contentContainerStyle={styles.content}
        data={favorites}
        initialNumToRender={8}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        renderItem={renderFavorite}
        ListHeaderComponent={<StackBackHeader title="Mis favoritos" />}
        ListEmptyComponent={
          <EmptyState
            title="Sin favoritos aún"
            description="Marca eventos con el corazón para encontrarlos rápido aquí."
            actionLabel="Explorar eventos"
            onAction={() => router.replace("/(tabs)")}
          />
        }
      />
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: "transparent", },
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
    title: { color: colors.heading, fontWeight: "800", fontFamily: Fuente.extra },
    meta: { color: colors.secondaryText, fontSize: 12, marginTop: 4 },
    price: { color: colors.accentText, fontWeight: "800", fontFamily: Fuente.extra, marginTop: 8 },
  });
