import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { EmptyState } from "@/components/empty-state";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { getMyTickets } from "@/src/services/tickets-service";
import type { Ticket } from "@/src/types";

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

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Volver</Text>
        </Pressable>

        <Text style={styles.title}>Historial de compras</Text>
        <Text style={styles.subtitle}>
          {purchases.length} compra{purchases.length === 1 ? "" : "s"} registrada
          {purchases.length === 1 ? "" : "s"}
        </Text>

        {purchases.length === 0 ? (
          <EmptyState
            title="Sin compras aún"
            description="Cuando compres entradas, aparecerán aquí con fecha, total y código."
            actionLabel="Explorar eventos"
            onAction={() => router.replace("/(tabs)")}
          />
        ) : (
          purchases.map((purchase) => (
            <View key={purchase.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.eventTitle}>{purchase.eventTitle}</Text>
                <Text style={styles.total}>${purchase.total}</Text>
              </View>
              <Text style={styles.meta}>{formatDate(purchase.createdAt)}</Text>
              <Text style={styles.meta}>
                Cantidad: {purchase.quantity} • Zona: {purchase.zone}
              </Text>
              <Text style={styles.code}>{purchase.codigo_unico}</Text>
              <Text style={styles.status}>
                {purchase.scanned ? "Escaneado" : "Confirmado"}
              </Text>
              <Pressable
                style={styles.viewTicketButton}
                onPress={() => router.push("/(tabs)/tickets")}
              >
                <Text style={styles.viewTicketText}>Ver entrada</Text>
              </Pressable>
            </View>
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
    content: { padding: 20, paddingBottom: 32 },
    backButton: { marginBottom: 12 },
    backText: { color: colors.accent, fontSize: 15, fontWeight: "600" },
    title: { color: colors.primary, fontSize: 24, fontWeight: "800" },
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
      color: colors.primary,
      fontSize: 16,
      fontWeight: "800",
      flex: 1,
      marginRight: 12,
    },
    total: { color: colors.accent, fontSize: 16, fontWeight: "800" },
    meta: { color: colors.secondaryText, fontSize: 12, marginTop: 6 },
    code: { color: colors.primary, fontSize: 13, fontWeight: "700", marginTop: 10 },
    status: { color: colors.success, fontSize: 12, fontWeight: "700", marginTop: 6 },
    viewTicketButton: {
      marginTop: 12,
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingVertical: 10,
      alignItems: "center",
    },
    viewTicketText: { color: "#fff", fontWeight: "800" },
  });
