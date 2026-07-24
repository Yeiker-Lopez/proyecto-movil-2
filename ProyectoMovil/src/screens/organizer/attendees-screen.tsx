import { StackBackHeader } from "@/components/stack-back-header";
import { useAppColors } from "@/src/context/theme-context";
import { getAllTickets, getTicketsForEvent } from "@/src/services/tickets-service";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface AttendeeRow {
  id: string;
  name: string;
  email: string;
  zone: string;
  date: string;
  scanned: boolean;
}

export function AttendeesScreen() {
  const params = useLocalSearchParams();
  const eventId = (params.id as string) || undefined;
  const eventTitle = (params.title as string) || "Evento";
  const colors = useAppColors();
  const styles = getStyles(colors);
  const [attendees, setAttendees] = useState<AttendeeRow[]>([]);
  const [query, setQuery] = useState("");

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const tickets = eventId
          ? await getTicketsForEvent(eventId)
          : await getAllTickets();

        const mapped = tickets.map((ticket) => ({
          id: ticket.id,
          name: ticket.holder,
          email: "-",
          zone: ticket.zone,
          date: ticket.createdAt,
          scanned: ticket.scanned,
        }));
        setAttendees(mapped);
      })();
    }, [eventId]),
  );

  const filtered = attendees.filter((attendee) =>
    `${attendee.name} ${attendee.zone}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <StackBackHeader title="Asistentes" />
        <Text style={styles.eventTitle}>{eventTitle}</Text>
        <Text style={styles.counter}>{filtered.length} registrados</Text>

        <TextInput
          style={styles.search}
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar asistente..."
          placeholderTextColor={colors.secondaryText}
        />

        {filtered.map((attendee) => (
          <View key={attendee.id} style={styles.row}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {attendee.name.slice(0, 2).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{attendee.name}</Text>
              <Text style={styles.meta}>
                {attendee.email} • {attendee.zone}
              </Text>
            </View>
            <View
              style={[
                styles.badge,
                attendee.scanned ? styles.badgeScanned : styles.badgeConfirmed,
              ]}
            >
              <Text style={styles.badgeText}>
                {attendee.scanned ? "Escaneado" : "Confirmado"}
              </Text>
            </View>
          </View>
        ))}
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
    eventTitle: { color: colors.accent, fontWeight: "700", marginBottom: 4 },
    counter: { color: colors.secondaryText, marginBottom: 12 },
    search: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      marginBottom: 16,
      color: colors.text,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 14,
      padding: 14,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },
    avatar: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.accent,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    avatarText: { color: "#fff", fontWeight: "800" },
    name: { color: colors.primary, fontWeight: "700" },
    meta: { color: colors.secondaryText, fontSize: 12, marginTop: 4 },
    badge: {
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingVertical: 4,
      marginLeft: 8,
    },
    badgeConfirmed: { backgroundColor: colors.success },
    badgeScanned: { backgroundColor: colors.secondaryText },
    badgeText: { color: "#fff", fontSize: 10, fontWeight: "700" },
  });
