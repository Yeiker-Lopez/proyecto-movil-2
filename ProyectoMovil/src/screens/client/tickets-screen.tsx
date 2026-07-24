import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Image,
  Linking,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";

import { EmptyState } from "@/components/empty-state";
import { LoadingState } from "@/components/loading-state";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { getEventById } from "@/src/services/events-service";
import { getTicketsForUser, type Ticket } from "@/src/services/tickets-service";
import { buildGoogleCalendarUrl } from "@/src/utils/maps";
import type { EventItem } from "@/src/types";

type TicketWithEvent = Ticket & { event?: EventItem | null };

export function TicketsScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const router = useRouter();
  const { user } = useAuth();
  const [tickets, setTickets] = useState<TicketWithEvent[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) {
      setTickets([]);
      setLoading(false);
      return;
    }
    const userTickets = await getTicketsForUser(user.id);
    const enriched = await Promise.all(
      userTickets.map(async (ticket) => ({
        ...ticket,
        event: await getEventById(ticket.eventId),
      })),
    );
    setTickets(enriched);
    setLoading(false);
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

  const onShare = async (code: string) => {
    try {
      await Share.share({ message: `Mi entrada EventosManta: ${code}` });
    } catch (error) {
      console.warn("Error sharing", error);
    }
  };

  const onAddReminder = async (ticket: TicketWithEvent) => {
    const event = ticket.event ?? (await getEventById(ticket.eventId));
    if (!event) {
      return;
    }
    Linking.openURL(
      buildGoogleCalendarUrl({
        title: event.title,
        date: event.date,
        time: event.time,
        location: `${event.address}, ${event.city}`,
        details: `Código: ${ticket.codigo_unico}`,
      }),
    );
  };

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
          <Text style={styles.title}>Mis entradas</Text>
          <Text style={styles.subtitle}>
            {tickets.length} ticket{tickets.length === 1 ? "" : "s"} activo
            {tickets.length === 1 ? "" : "s"}
          </Text>
        </LinearGradient>

        <View style={styles.body}>
          {loading ? (
            <LoadingState message="Cargando entradas..." />
          ) : tickets.length === 0 ? (
            <EmptyState
              title="No tienes entradas aún"
              description="Explora eventos en Manta y compra tu primera entrada."
              actionLabel="Explorar eventos"
              onAction={() => router.replace("/(tabs)")}
            />
          ) : (
            tickets.map((ticket) => (
              <View style={styles.ticketCard} key={ticket.id}>
                {ticket.event?.image ? (
                  <Image
                    source={{ uri: ticket.event.image }}
                    style={styles.ticketBanner}
                  />
                ) : null}

                <View style={styles.ticketContent}>
                  <View style={styles.ticketTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.ticketEvent}>{ticket.eventTitle}</Text>
                      <Text style={styles.ticketMeta}>
                        {ticket.event
                          ? `${ticket.event.date} • ${ticket.event.city}`
                          : ticket.createdAt}
                      </Text>
                    </View>
                    <View style={[styles.badge, ticket.scanned && styles.badgeUsed]}>
                      <Text style={[styles.badgeText, ticket.scanned && styles.badgeTextUsed]}>
                        {ticket.scanned ? "Utilizada" : "Confirmada"}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.ticketBody}>
                    <View style={styles.infoColumn}>
                      <Text style={styles.infoLabel}>Titular</Text>
                      <Text style={styles.infoValue}>{ticket.holder}</Text>
                    </View>
                    <View style={styles.infoColumn}>
                      <Text style={styles.infoLabel}>Cantidad</Text>
                      <Text style={styles.infoValue}>{ticket.quantity}</Text>
                    </View>
                    <View style={styles.infoColumn}>
                      <Text style={styles.infoLabel}>Zona</Text>
                      <Text style={styles.infoValue}>{ticket.zone}</Text>
                    </View>
                    <View style={styles.infoColumn}>
                      <Text style={styles.infoLabel}>Total</Text>
                      <Text style={styles.infoPrice}>${ticket.total}</Text>
                    </View>
                  </View>

                  <View style={[styles.qrBox, ticket.scanned && styles.qrBoxUsed]}>
                    {ticket.scanned ? (
                      <Text style={styles.qrUsedText}>Entrada ya utilizada en el acceso</Text>
                    ) : (
                      <QRCode value={ticket.codigo_unico} size={150} />
                    )}
                  </View>
                  <Text style={styles.codeText}>{ticket.codigo_unico}</Text>

                  <View style={styles.actionsRow}>
                    <Pressable
                      style={styles.actionPrimary}
                      onPress={() => onShare(ticket.codigo_unico)}
                    >
                      <Text style={styles.actionPrimaryText}>Compartir</Text>
                    </Pressable>
                    <Pressable
                      style={styles.actionSecondary}
                      onPress={() => onAddReminder(ticket)}
                    >
                      <Text style={styles.actionSecondaryText}>Recordatorio</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ))
          )}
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
    hero: {
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 24,
      borderBottomLeftRadius: 24,
      borderBottomRightRadius: 24,
    },
    title: { color: "#fff", fontSize: 26, fontWeight: "900" },
    subtitle: { color: "#fff", fontSize: 14, marginTop: 6, opacity: 0.92 },
    body: { paddingHorizontal: 20, paddingTop: 16 },
    ticketCard: {
      backgroundColor: colors.surface,
      borderRadius: 22,
      overflow: "hidden",
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: colors.cardShadow,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.1,
      shadowRadius: 14,
      elevation: 5,
    },
    ticketBanner: { width: "100%", height: 90 },
    ticketContent: { padding: 16 },
    ticketTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 12,
    },
    ticketEvent: { color: colors.primary, fontSize: 18, fontWeight: "800" },
    ticketMeta: { color: colors.secondaryText, fontSize: 12, marginTop: 4 },
    badge: {
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    badgeUsed: {
      backgroundColor: "#d9d2cb",
    },
    badgeText: { color: "#fff", fontSize: 11, fontWeight: "700" },
    badgeTextUsed: { color: colors.secondaryText },
    ticketBody: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
    },
    infoColumn: { width: "48%", marginBottom: 10 },
    infoLabel: { color: colors.secondaryText, fontSize: 11, marginBottom: 2 },
    infoValue: { color: colors.primary, fontSize: 14, fontWeight: "700" },
    infoPrice: { color: colors.accent, fontSize: 14, fontWeight: "800" },
    qrBox: {
      alignItems: "center",
      backgroundColor: colors.background,
      borderRadius: 16,
      marginTop: 12,
      paddingVertical: 20,
    },
    qrBoxUsed: {
      opacity: 0.75,
      borderWidth: 1,
      borderColor: colors.border,
      borderStyle: "dashed",
    },
    qrUsedText: {
      color: colors.secondaryText,
      fontSize: 13,
      fontWeight: "700",
      textAlign: "center",
      paddingHorizontal: 20,
    },
    codeText: {
      color: colors.secondaryText,
      fontSize: 12,
      marginTop: 8,
      textAlign: "center",
    },
    actionsRow: {
      flexDirection: "row",
      gap: 10,
      marginTop: 14,
    },
    actionPrimary: {
      flex: 1,
      backgroundColor: colors.accent,
      borderRadius: 14,
      paddingVertical: 12,
      alignItems: "center",
    },
    actionPrimaryText: { color: "#fff", fontWeight: "800" },
    actionSecondary: {
      flex: 1,
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 14,
      paddingVertical: 12,
      alignItems: "center",
    },
    actionSecondaryText: { color: colors.primary, fontWeight: "700" },
  });
