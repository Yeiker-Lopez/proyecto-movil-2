import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/empty-state";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { getMyTickets } from "@/src/services/tickets-service";
import type { Ticket } from "@/src/types";
import { Fuente } from "@/constants/theme";

function formatDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleDateString("es-EC", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function PurchaseHistoryScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const router = useRouter();
  const { user } = useAuth();
  const [purchases, setPurchases] = useState<Ticket[]>([]);

  useFocusEffect(
    useCallback(() => {
      if (!user) {
        setPurchases([]);
        return;
      }
      getMyTickets().then((tickets) => {
        setPurchases(
          [...tickets].sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          ),
        );
      });
    }, [user]),
  );

  const renderPurchase = ({ item }: { item: Ticket }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.eventTitle}>{item.eventTitle}</Text>
        <Text style={styles.total}>${item.total}</Text>
      </View>
      <Text style={styles.meta}>{formatDate(item.createdAt)}</Text>
      <Text style={styles.meta}>
        Cantidad: {item.quantity} • Zona: {item.zone}
      </Text>
      <Text style={styles.code}>{item.codigo_unico}</Text>
      <Text style={styles.status}>
        {item.scanned ? "Escaneado" : "Confirmado"}
      </Text>
      <Pressable
        style={styles.viewTicketButton}
        onPress={() => router.push("/(tabs)/tickets")}
      >
        <Text style={styles.viewTicketText}>Ver entrada</Text>
      </Pressable>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        contentContainerStyle={styles.content}
        data={purchases}
        initialNumToRender={8}
        keyExtractor={(item) => item.id}
        renderItem={renderPurchase}
        ListEmptyComponent={
          <EmptyState
            title="Sin compras aún"
            description="Cuando compres entradas, aparecerán aquí con fecha, total y código."
            actionLabel="Explorar eventos"
            onAction={() => router.replace("/(tabs)")}
          />
        }
        ListHeaderComponent={
          <View>
            <Pressable onPress={() => router.back()} style={styles.backButton}>
              <Text style={styles.backText}>← Volver</Text>
            </Pressable>

            <Text style={styles.title}>Historial de compras</Text>
            <Text style={styles.subtitle}>
              {purchases.length} compra{purchases.length === 1 ? "" : "s"}{" "}
              registrada{purchases.length === 1 ? "" : "s"}
            </Text>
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
    container: { flex: 1, backgroundColor: "transparent", },
    content: { padding: 20, paddingBottom: 32 },
    backButton: { marginBottom: 12 },
    backText: { color: colors.primaryStrong, fontSize: 15, fontWeight: "600", fontFamily: Fuente.semi },
    title: { color: colors.heading, fontSize: 24, fontWeight: "800", fontFamily: Fuente.extra },
    subtitle: { color: colors.secondaryText, fontSize: 14, marginTop: 6, marginBottom: 20 },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cardHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
    },
    eventTitle: {
      color: colors.heading,
      fontSize: 16,
      fontWeight: "800", fontFamily: Fuente.extra,
      flex: 1,
      marginRight: 12,
    },
    total: { color: colors.accentText, fontSize: 16, fontWeight: "800", fontFamily: Fuente.extra },
    meta: { color: colors.secondaryText, fontSize: 12, marginTop: 6 },
    code: { color: colors.heading, fontSize: 13, fontWeight: "700", fontFamily: Fuente.negrita, marginTop: 10 },
    status: { color: colors.success, fontSize: 12, fontWeight: "700", fontFamily: Fuente.negrita, marginTop: 6 },
    viewTicketButton: {
      marginTop: 12,
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingVertical: 10,
      alignItems: "center",
    },
    viewTicketText: { color: "#fff", fontWeight: "800", fontFamily: Fuente.extra },
  });

