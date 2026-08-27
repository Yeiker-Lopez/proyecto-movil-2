import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/empty-state";
import { StackBackHeader } from "@/components/stack-back-header";
import { Glyph, Space, Type, Fuente } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";
import {
  getAdminSummary,
  getOrganizerRequests,
  type AdminSummary,
  type OrganizerRequest,
} from "@/src/services/admin-service";

const ESTADOS = [
  { key: "pendiente", label: "Pendientes" },
  { key: "aprobado", label: "Aprobadas" },
  { key: "rechazado", label: "Rechazadas" },
] as const;

/**
 * Panel de moderacion del administrador.
 *
 * Sin esta pantalla la aprobacion de organizadores solo existia por API: un
 * organizador podia quedarse esperando indefinidamente.
 */
export function AdminRequestsScreen() {
  const router = useRouter();
  const colors = useAppColors();
  const styles = getStyles(colors);

  const [estado, setEstado] =
    useState<OrganizerRequest["status"]>("pendiente");
  const [requests, setRequests] = useState<OrganizerRequest[]>([]);
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [nextSummary, nextRequests] = await Promise.all([
        getAdminSummary(),
        getOrganizerRequests(estado),
      ]);
      setSummary(nextSummary);
      setRequests(nextRequests);
      setLoadError(null);
    } catch {
      setLoadError("No pudimos cargar las solicitudes. Revisa tu conexión.");
    }

    setLoading(false);
  }, [estado]);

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

  const renderRequest = ({ item }: { item: OrganizerRequest }) => (
    <Pressable
      style={styles.card}
      onPress={() =>
        router.push({ pathname: "/admin/request", params: { id: item.id } })
      }
      accessibilityRole="button"
    >
      <View style={styles.cardBody}>
        <Text style={styles.venue} numberOfLines={1}>
          {item.venueName ?? "Sin nombre de local"}
        </Text>
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {item.eventTypes ?? "Sin tipo declarado"}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {item.email}
          {item.phone ? ` ${Glyph.bullet} ${item.phone}` : ""}
        </Text>
      </View>
      <Text style={styles.chevron}>{Glyph.chevron}</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <FlatList
        contentContainerStyle={styles.content}
        data={loading ? [] : requests}
        keyExtractor={(item) => item.id}
        renderItem={renderRequest}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator
              color={colors.primaryStrong}
              style={styles.loader}
            />
          ) : (
            <EmptyState
              title={
                loadError ??
                `Sin solicitudes ${
                  estado === "pendiente" ? "pendientes" : `en «${estado}»`
                }`
              }
              description={
                loadError
                  ? "Vuelve a intentarlo en unos segundos."
                  : "Aquí aparecerán las solicitudes de organizador conforme lleguen."
              }
            />
          )
        }
        ListHeaderComponent={
          <View>
            <StackBackHeader title="Moderación" />

            {summary ? (
              <View style={styles.summaryRow}>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryValue}>
                    {summary.pendingRequests}
                  </Text>
                  <Text style={styles.summaryLabel}>Pendientes</Text>
                </View>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryValue}>
                    {summary.approvedOrganizers}
                  </Text>
                  <Text style={styles.summaryLabel}>Organizadores</Text>
                </View>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryValue}>{summary.totalEvents}</Text>
                  <Text style={styles.summaryLabel}>Eventos</Text>
                </View>
              </View>
            ) : null}

            <View style={styles.tabs}>
              {ESTADOS.map((opcion) => {
                const activa = estado === opcion.key;
                return (
                  <Pressable
                    key={opcion.key}
                    onPress={() => {
                      setLoading(true);
                      setEstado(opcion.key);
                    }}
                    style={[styles.tab, activa && styles.tabActive]}
                  >
                    <Text
                      style={[styles.tabText, activa && styles.tabTextActive]}
                    >
                      {opcion.label}
                    </Text>
                  </Pressable>
                );
              })}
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
    content: { paddingHorizontal: Space.lg, paddingBottom: 100 },
    loader: { marginTop: Space.xl },
    summaryRow: { flexDirection: "row", gap: Space.sm, marginBottom: Space.md },
    summaryCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: Space.md - 2,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
    },
    summaryValue: { ...Type.title, color: colors.accentText },
    summaryLabel: {
      ...Type.caption,
      color: colors.secondaryText,
      marginTop: 2,
    },
    tabs: { flexDirection: "row", gap: Space.sm, marginBottom: Space.md },
    tab: {
      paddingHorizontal: Space.md - 2,
      paddingVertical: Space.sm,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
    },
    tabActive: {
      backgroundColor: colors.primaryStrong,
      borderColor: colors.primaryStrong,
    },
    tabText: { ...Type.caption, color: colors.text },
    tabTextActive: { color: colors.onPrimaryStrong, fontWeight: "800", fontFamily: Fuente.extra },
    card: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: Space.md - 2,
      marginBottom: Space.sm + 2,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
    },
    cardBody: { flex: 1, minWidth: 0 },
    venue: { ...Type.bodyStrong, color: colors.heading, fontWeight: "800", fontFamily: Fuente.extra },
    name: { ...Type.body, color: colors.text, marginTop: 2 },
    meta: { ...Type.caption, color: colors.secondaryText, marginTop: 2 },
    chevron: {
      ...Type.title,
      color: colors.secondaryText,
      marginLeft: Space.sm,
    },
  });
