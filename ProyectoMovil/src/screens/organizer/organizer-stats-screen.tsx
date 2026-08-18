import { StackBackHeader } from "@/components/stack-back-header";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { getEventsByOrganizer } from "@/src/services/events-service";
import {
  getOrganizerStats,
  getSoldCountForEvent,
} from "@/src/services/organizer-service";
import { getOrganizerTickets } from "@/src/services/tickets-service";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { EventItem } from "@/src/types";

export function OrganizerStatsScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const { user } = useAuth();
  const [stats, setStats] = useState({
    activeEvents: 0,
    ticketsSold: 0,
    revenue: 0,
  });
  const [events, setEvents] = useState<EventItem[]>([]);
  const [soldMap, setSoldMap] = useState<Record<string, number>>({});

  useFocusEffect(
    useCallback(() => {
      if (!user) {
        return;
      }
      (async () => {
        const [organizerStats, organizerEvents, tickets] = await Promise.all([
          getOrganizerStats(user.id),
          getEventsByOrganizer(user.id),
          getOrganizerTickets(user.id),
        ]);
        setStats(organizerStats);
        setEvents(organizerEvents);
        const map: Record<string, number> = {};
        organizerEvents.forEach((event) => {
          map[event.id] = getSoldCountForEvent(event.id, tickets);
        });
        setSoldMap(map);
      })();
    }, [user]),
  );

  const renderEvent = ({ item }: { item: EventItem }) => (
    <View style={styles.eventRow}>
      <Text style={styles.eventTitle}>{item.title}</Text>
      <Text style={styles.eventMeta}>
        Vendidas: {soldMap[item.id] ?? 0} • Disponibles: {item.available}
      </Text>
      <Text style={styles.eventMeta}>
        Ingresos estimados: ${(soldMap[item.id] ?? 0) * (item.price ?? 0)}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <FlatList
        contentContainerStyle={styles.content}
        data={events}
        initialNumToRender={10}
        keyExtractor={(item) => item.id}
        renderItem={renderEvent}
        ListHeaderComponent={
          <View>
            <StackBackHeader title="Estadísticas" />
            <Text style={styles.subtitle}>Resumen de tus eventos y ventas.</Text>

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{stats.activeEvents}</Text>
                <Text style={styles.statLabel}>Eventos activos</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={[styles.statValue, styles.statGreen]}>
                  {stats.ticketsSold}
                </Text>
                <Text style={styles.statLabel}>Entradas vendidas</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>${stats.revenue}</Text>
                <Text style={styles.statLabel}>Ingresos totales</Text>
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
    container: { flex: 1, backgroundColor: colors.background },
    content: { paddingHorizontal: 20, paddingBottom: 32 },
    subtitle: { color: colors.secondaryText, marginBottom: 16 },
    statsRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
    statCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    statValue: { color: colors.accentText, fontSize: 20, fontWeight: "800" },
    statGreen: { color: colors.success },
    statLabel: { color: colors.secondaryText, fontSize: 12, marginTop: 4 },
    eventRow: {
      backgroundColor: colors.surface,
      borderRadius: 14,
      padding: 14,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },
    eventTitle: { color: colors.heading, fontWeight: "700" },
    eventMeta: { color: colors.secondaryText, fontSize: 12, marginTop: 6 },
  });
