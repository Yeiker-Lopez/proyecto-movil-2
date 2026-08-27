import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Swipeable } from "react-native-gesture-handler";

import { OrganizerHeroHeader } from "@/components/organizer-hero-header";
import { OrganizerStatusBanner } from "@/components/organizer-status-banner";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { useToast } from "@/src/context/toast-context";
import { deleteEvent, getAllMyEvents } from "@/src/services/events-service";
import {
  getOrganizerStats,
  getSalesByEvent,
} from "@/src/services/organizer-service";
import type { EventItem } from "@/src/types";
import { Fuente } from "@/constants/theme";

export function DashboardScreen() {
  const router = useRouter();
  const colors = useAppColors();
  const styles = getStyles(colors);
  const { user } = useAuth();
  const { showToast } = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [stats, setStats] = useState({
    activeEvents: 0,
    totalEvents: 0,
    ticketsSold: 0,
    revenue: 0,
  });
  const [soldMap, setSoldMap] = useState<Record<string, number>>({});

  const loadData = useCallback(async () => {
    if (!user) {
      return;
    }

    // Tres peticiones fijas, independientemente de cuantos eventos haya.
    // Antes eran una por evento mas dos.
    try {
      const [organizerEvents, organizerStats, ventas] = await Promise.all([
        getAllMyEvents(),
        getOrganizerStats(),
        getSalesByEvent(),
      ]);
      setEvents(organizerEvents);
      setStats(organizerStats);
      setSoldMap(ventas);
    } catch {
      showToast("No pudimos cargar tu panel. Revisa tu conexión.", "error");
    }
  }, [showToast, user]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const handleDelete = (event: EventItem) => {
    Alert.alert(
      "Eliminar evento",
      `¿Eliminar "${event.title}"?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            await deleteEvent(event.id);
            showToast(`"${event.title}" fue eliminado.`, "success");
            loadData();
          },
        },
      ],
    );
  };

  const renderActions = (event: EventItem) => (
    <View style={styles.swipeActions}>
      <Pressable
        style={styles.editAction}
        onPress={() =>
          router.push({
            pathname: "/organizer/edit-event",
            params: { id: event.id },
          })
        }
      >
        <Text style={styles.actionText}>Editar</Text>
      </Pressable>
      <Pressable
        style={styles.deleteAction}
        onPress={() => handleDelete(event)}
      >
        <Text style={styles.actionText}>Eliminar</Text>
      </Pressable>
    </View>
  );

  const renderEvent = ({ item }: { item: EventItem }) => {
    const sold = soldMap[item.id] ?? item.capacity - item.available;

    return (
      <View style={styles.row}>
        <Swipeable renderRightActions={() => renderActions(item)}>
          <Pressable
            style={styles.eventCard}
            onPress={() =>
              router.push({
                pathname: "/organizer/attendees",
                params: { id: item.id, title: item.title },
              })
            }
          >
            <Image source={{ uri: item.image }} style={styles.thumb} />
            <View style={styles.eventInfo}>
              <Text style={styles.eventTitle}>{item.title}</Text>
              <Text style={styles.eventMeta}>
                {item.date} • {sold}/{item.capacity} vendidos
              </Text>
              <Text style={styles.eventPrice}>
                {item.price === 0 ? "Gratis" : `$${item.price}`}
              </Text>
            </View>
            <Pressable
              style={styles.scanButton}
              onPress={() =>
                router.push({
                  pathname: "/organizer/scan-qr",
                  params: { id: item.id, title: item.title },
                })
              }
            >
              <Text style={styles.scanText}>QR</Text>
            </Pressable>
          </Pressable>
        </Swipeable>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <FlatList
        contentContainerStyle={styles.content}
        data={events}
        initialNumToRender={8}
        keyExtractor={(item) => item.id}
        renderItem={renderEvent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <OrganizerHeroHeader
              greeting={`Hola, ${user?.name ?? "Organizador"}`}
              title="Dashboard"
              description="Resumen de ventas, ingresos y gestión de eventos."
            />

            <OrganizerStatusBanner />

            <View style={styles.body}>
              <Pressable
                onPress={() => router.replace("/(tabs)")}
                style={styles.backToEventsButton}
              >
                <Text style={styles.backToEventsText}>
                  ← Volver a explorar eventos
                </Text>
              </Pressable>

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
                  <Text style={styles.statLabel}>Ingresos</Text>
                </View>
              </View>

              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Mis eventos</Text>
                <Text style={styles.sectionHint}>
                  Desliza para editar o eliminar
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
    container: { flex: 1, backgroundColor: "transparent", },
    content: { paddingBottom: 100 },
    body: { paddingHorizontal: 20, paddingTop: 8 },
    // El margen lateral que antes daba `body` a las tarjetas, ahora que cada
    // una es un elemento suelto del FlatList.
    row: { paddingHorizontal: 20 },
    backToEventsButton: {
      alignSelf: "flex-start",
      marginBottom: 16,
      paddingVertical: 6,
    },
    backToEventsText: { color: colors.primaryStrong, fontSize: 14, fontWeight: "700", fontFamily: Fuente.negrita },
    statsRow: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 20,
    },
    statCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    statValue: { color: colors.accentText, fontSize: 18, fontWeight: "800", fontFamily: Fuente.extra },
    statGreen: { color: colors.success },
    statLabel: { color: colors.secondaryText, fontSize: 11, marginTop: 4 },
    sectionHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 12,
    },
    sectionTitle: {
      color: colors.heading,
      fontSize: 18,
      fontWeight: "700", fontFamily: Fuente.negrita,
    },
    sectionHint: { color: colors.secondaryText, fontSize: 11 },
    eventCard: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      marginBottom: 12,
      padding: 12,
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    thumb: { width: 64, height: 64, borderRadius: 12 },
    eventInfo: { flex: 1, marginLeft: 12 },
    eventTitle: { color: colors.heading, fontSize: 16, fontWeight: "700", fontFamily: Fuente.negrita },
    eventMeta: { color: colors.secondaryText, fontSize: 12, marginTop: 6 },
    eventPrice: {
      color: colors.accentText,
      fontSize: 14,
      fontWeight: "700", fontFamily: Fuente.negrita,
      marginTop: 8,
    },
    scanButton: {
      backgroundColor: colors.accent,
      borderRadius: 10,
      paddingHorizontal: 10,
      paddingVertical: 8,
      marginLeft: 8,
    },
    scanText: { color: "#fff", fontWeight: "800", fontFamily: Fuente.extra, fontSize: 12 },
    swipeActions: { flexDirection: "row", marginBottom: 12, marginLeft: 8 },
    editAction: {
      backgroundColor: colors.heading,
      justifyContent: "center",
      paddingHorizontal: 16,
      borderTopLeftRadius: 16,
      borderBottomLeftRadius: 16,
    },
    deleteAction: {
      backgroundColor: colors.danger,
      justifyContent: "center",
      paddingHorizontal: 16,
      borderTopRightRadius: 16,
      borderBottomRightRadius: 16,
    },
    actionText: { color: colors.onHeading, fontWeight: "700", fontFamily: Fuente.negrita },
  });
