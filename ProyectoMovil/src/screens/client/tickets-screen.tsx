import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  FlatList,
  Image,
  Linking,
  Pressable,
  RefreshControl,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import QRCode from "react-native-qrcode-svg";

import { EmptyState } from "@/components/empty-state";
import { LoadingState } from "@/components/loading-state";
import { PhotoBand, useBandaAltura } from "@/components/photo-band";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { getEventById } from "@/src/services/events-service";
import { getMyTickets } from "@/src/services/tickets-service";
import type { EventItem, Ticket } from "@/src/types";
import { buildGoogleCalendarUrl } from "@/src/utils/maps";
import { Fuente, Space, Type } from "@/constants/theme";

type TicketWithEvent = Ticket & { event?: EventItem | null };

export function TicketsScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const router = useRouter();
  // La cabecera arranca donde la banda ya se fundio con el fondo: sobre la
  // fotografia no va texto.
  const alturaBanda = useBandaAltura("entradas");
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

    let enriched;

    try {
      const userTickets = await getMyTickets();
      enriched = await Promise.all(
        userTickets.map(async (ticket) => ({
          ...ticket,
          event: await getEventById(ticket.eventId),
        })),
      );
    } catch {
      // Sin captura, un fallo de red dejaba la pantalla en «Cargando...» para
      // siempre, porque `setLoading(false)` nunca llegaba a ejecutarse.
      setTickets([]);
      setLoading(false);
      return;
    }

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

  const renderTicket = ({ item }: { item: TicketWithEvent }) => (
    <View style={styles.row}>
      <View style={styles.ticketCard}>
        {item.event?.image ? (
          <Image
            source={{ uri: item.event.image }}
            style={styles.ticketBanner}
          />
        ) : null}

        <View style={styles.ticketContent}>
          <View style={styles.ticketTop}>
            <View style={styles.ticketHeading}>
              <Text style={styles.ticketEvent}>{item.eventTitle}</Text>
              <Text style={styles.ticketMeta}>
                {item.event
                  ? `${item.event.date} • ${item.event.city}`
                  : item.createdAt}
              </Text>
            </View>
            <View style={[styles.badge, item.scanned && styles.badgeUsed]}>
              <Text
                style={[styles.badgeText, item.scanned && styles.badgeTextUsed]}
              >
                {item.scanned ? "Utilizada" : "Confirmada"}
              </Text>
            </View>
          </View>

          <View style={styles.ticketBody}>
            <View style={styles.infoColumn}>
              <Text style={styles.infoLabel}>Titular</Text>
              <Text style={styles.infoValue}>{item.holder}</Text>
            </View>
            <View style={styles.infoColumn}>
              <Text style={styles.infoLabel}>Cantidad</Text>
              <Text style={styles.infoValue}>{item.quantity}</Text>
            </View>
            <View style={styles.infoColumn}>
              <Text style={styles.infoLabel}>Zona</Text>
              <Text style={styles.infoValue}>{item.zone}</Text>
            </View>
            <View style={styles.infoColumn}>
              <Text style={styles.infoLabel}>Total</Text>
              <Text style={styles.infoPrice}>${item.total}</Text>
            </View>
          </View>

          <View style={[styles.qrBox, item.scanned && styles.qrBoxUsed]}>
            {item.scanned ? (
              <Text style={styles.qrUsedText}>
                Entrada ya utilizada en el acceso
              </Text>
            ) : (
              <QRCode value={item.codigo_unico} size={150} />
            )}
          </View>
          <Text style={styles.codeText}>{item.codigo_unico}</Text>

          <View style={styles.actionsRow}>
            <Pressable
              style={styles.actionPrimary}
              onPress={() => onShare(item.codigo_unico)}
            >
              <Text style={styles.actionPrimaryText}>Compartir</Text>
            </Pressable>
            <Pressable
              style={styles.actionSecondary}
              onPress={() => onAddReminder(item)}
            >
              <Text style={styles.actionSecondaryText}>Recordatorio</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      {/* La fotografia marca donde estas, no por donde pasas. */}
      <PhotoBand variante="entradas" />

      <FlatList
        contentContainerStyle={[styles.content, { paddingTop: alturaBanda }]}
        data={loading ? [] : tickets}
        initialNumToRender={4}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        renderItem={renderTicket}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.row}>
            {loading ? (
              <LoadingState message="Cargando entradas..." />
            ) : (
              <EmptyState
                icon="ticket-outline"
                title="No tienes entradas aún"
                description="Explora eventos en Manta y compra tu primera entrada."
                actionLabel="Explorar eventos"
                onAction={() => router.replace("/(tabs)")}
              />
            )}
          </View>
        }
        ListHeaderComponent={
          <View style={styles.hero}>
            <Text style={styles.title}>Mis entradas</Text>
            <Text style={styles.subtitle}>
              {tickets.length} ticket{tickets.length === 1 ? "" : "s"} activo
              {tickets.length === 1 ? "" : "s"}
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
    container: { flex: 1, backgroundColor: "transparent" },
    content: { paddingBottom: Space.lg },
    /**
     * Mismo patron que «Explorar» y «Asistente»: titulo grande directamente
     * sobre el fondo, sin banda blanca propia. La franja opaca partia la
     * pantalla en dos y hacia que lo de abajo pareciera desconectado.
     */
    hero: {
      paddingHorizontal: Space.lg,
      // El hueco superior lo pone la banda; ver `alturaBanda`.
      paddingBottom: Space.md,
    },
    title: {
      ...Type.display,
      fontSize: 30,
      lineHeight: 35,
      letterSpacing: -0.9,
      fontFamily: Fuente.extra,
      color: colors.heading,
    },
    subtitle: {
      ...Type.caption,
      color: colors.secondaryOnPhoto,
      marginTop: 2,
    },
    // El margen que antes daba `body`, ahora que cada entrada es un elemento
    // suelto del FlatList.
    row: { paddingHorizontal: Space.lg, paddingTop: Space.md },
    ticketHeading: { flex: 1 },
    ticketCard: {
      backgroundColor: colors.surface,
      borderRadius: 22,
      overflow: "hidden",
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: colors.cardShadow,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.09,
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
    ticketEvent: {
      color: colors.heading,
      fontSize: 18,
      fontWeight: "800",
      fontFamily: Fuente.extra,
    },
    ticketMeta: { color: colors.secondaryText, fontSize: 12, marginTop: 4 },
    badge: {
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    badgeUsed: {
      backgroundColor: colors.border,
    },
    badgeText: {
      color: "#fff",
      fontSize: 11,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
    },
    badgeTextUsed: { color: colors.secondaryText },
    ticketBody: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
    },
    infoColumn: { width: "48%", marginBottom: 10 },
    infoLabel: { color: colors.secondaryText, fontSize: 11, marginBottom: 2 },
    infoValue: {
      color: colors.heading,
      fontSize: 14,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
    },
    infoPrice: {
      color: colors.accentText,
      fontSize: 14,
      fontWeight: "800",
      fontFamily: Fuente.extra,
    },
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
      fontFamily: Fuente.negrita,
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
    actionPrimaryText: {
      color: "#fff",
      fontWeight: "800",
      fontFamily: Fuente.extra,
    },
    actionSecondary: {
      flex: 1,
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 14,
      paddingVertical: 12,
      alignItems: "center",
    },
    actionSecondaryText: {
      color: colors.heading,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
    },
  });
