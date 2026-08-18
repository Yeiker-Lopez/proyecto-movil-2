import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAppColors, useAppTheme } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { useToast } from "@/src/context/toast-context";
import { getFavoriteIds } from "@/src/services/favorites-service";
import { getMyTickets } from "@/src/services/tickets-service";
import { getOrganizerStats } from "@/src/services/organizer-service";
import { Glyph } from "@/constants/theme";

// Sin iconos: la navegacion de menus se indica solo con el caracter «›».
const accountItems = [
  { label: "Mi perfil", action: "profile" },
  { label: "Mis favoritos", action: "favorites" },
];

/** Solo para quien la API autoriza a publicar; a un cliente le daria 403. */
const organizerItems = [{ label: "Publicar evento", action: "create-event" }];

const activityItems = [
  { label: "Mis entradas", action: "tickets" },
  { label: "Historial de compras", action: "history" },
];

const appItems = [
  { label: "Notificaciones", action: "notifications" },
  { label: "Configuración", action: "settings" },
];

export function ProfileScreen() {
  const colors = useAppColors();
  const { effectiveMode } = useAppTheme();
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const styles = getStyles(colors, effectiveMode);
  const [ticketCount, setTicketCount] = useState(0);
  const [favoriteCount, setFavoriteCount] = useState(0);
  const [hasPublishedEvents, setHasPublishedEvents] = useState(false);
  // Lo decide la API, no el rol: un organizador pendiente de revision todavia
  // no puede publicar y no debe ver la opcion.
  const puedePublicar = user?.canPublish ?? false;

  useFocusEffect(
    useCallback(() => {
      if (!user) {
        setTicketCount(0);
        setFavoriteCount(0);
        setHasPublishedEvents(false);
        return;
      }
      getMyTickets().then((tickets) => setTicketCount(tickets.length));
      getFavoriteIds().then((ids) => setFavoriteCount(ids.length));
      // Basta con las cifras: pedir todos los eventos solo para saber si hay
      // alguno era desproporcionado.
      getOrganizerStats().then((s) => setHasPublishedEvents(s.totalEvents > 0));
    }, [user]),
  );

  // If not logged, render a minimal profile with theme toggle and prompt to login/register
  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <LinearGradient
            colors={[colors.headerStart, colors.headerEnd]}
            style={styles.hero}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>CL</Text>
            </View>
            <Text style={styles.name}>Invitado</Text>
            <Text style={styles.email}>Inicia sesión para más funciones</Text>
          </LinearGradient>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Ajustes básicos</Text>
            <Pressable onPress={() => router.push('/login')} style={styles.option}>
              <Text style={styles.optionText}>Iniciar sesión / Crear cuenta</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/settings')} style={styles.option}>
              <Text style={styles.optionText}>Tema / Modo oscuro</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const handleMenuPress = (action: string) => {
    switch (action) {
      case "profile":
        router.push("/profile-edit");
        break;
      case "favorites":
        router.push("/favorites");
        break;
      case "create-event":
        router.push("/create-event");
        break;
      case "tickets":
        router.push("/(tabs)/tickets");
        break;
      case "history":
        router.push("/purchase-history");
        break;
      case "notifications":
        router.push("/notifications");
        break;
      case "settings":
        router.push("/settings");
        break;
      case "admin":
        router.push("/admin");
        break;
      default:
        break;
    }
  };

  const handleLogout = () => {
    Alert.alert(
      "Cerrar sesión",
      "¿Quieres salir de tu cuenta?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Cerrar sesión",
          style: "destructive",
          onPress: async () => {
            await logout();
            showToast("Sesión cerrada correctamente.", "success");
            router.replace("/login");
          },
        },
      ],
    );
  };

  const renderSection = (
    title: string,
    items: { label: string; action: string }[],
  ) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {items.map((item) => (
        <Pressable
          key={item.label}
          onPress={() => handleMenuPress(item.action)}
          style={styles.option}
        >
          <Text style={styles.optionText}>{item.label}</Text>
          <Text style={styles.optionArrow}>{Glyph.chevron}</Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={[colors.headerStart, colors.headerEnd]}
          style={styles.hero}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.name?.slice(0, 2).toUpperCase() ?? "CL"}
            </Text>
          </View>
          <Text style={styles.name}>{user?.name ?? "Cliente"}</Text>
          <Text style={styles.email}>
            {user?.email ?? "cliente@eventosmanta.com"}
          </Text>
        </LinearGradient>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{ticketCount}</Text>
            <Text style={styles.statLabel}>Entradas</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{favoriteCount}</Text>
            <Text style={styles.statLabel}>Favoritos</Text>
          </View>
        </View>

        {renderSection(
          "Mi cuenta",
          puedePublicar ? [...accountItems, ...organizerItems] : accountItems,
        )}
        {renderSection("Mis eventos", activityItems)}
        {renderSection("App", appItems)}

        {/* Solo el administrador ve la moderacion. */}
        {user?.role === "admin"
          ? renderSection("Administración", [
              { label: "Solicitudes de organizador", action: "admin" },
            ])
          : null}

        {(user?.role === "organizador" || hasPublishedEvents) && (
          <View style={styles.eventManagementActions}>
            <Pressable
              onPress={() => router.push("/organizer/dashboard")}
              style={styles.organizerButton}
            >
              <Text style={styles.organizerButtonText}>
                Ir a mi dashboard de eventos
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.push("/organizer/scan-qr")}
              style={styles.scanButton}
            >
              <Text style={styles.scanButtonText}>Escanear QR de entradas</Text>
            </Pressable>
          </View>
        )}

        <Pressable onPress={handleLogout} style={styles.logoutButton}>
          <Text style={styles.logoutText}>Cerrar Sesión</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
  mode: "light" | "dark",
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { paddingBottom: 100 },
    hero: {
      alignItems: "center",
      paddingTop: 24,
      paddingBottom: 28,
      borderBottomLeftRadius: 24,
      borderBottomRightRadius: 24,
    },
    avatar: {
      alignItems: "center",
      backgroundColor: colors.accent,
      borderRadius: 999,
      height: 76,
      justifyContent: "center",
      width: 76,
      borderWidth: 3,
      borderColor: "rgba(255,255,255,0.35)",
    },
    avatarText: { color: "#fff", fontSize: 24, fontWeight: "800" },
    name: {
      color: "#fff",
      fontSize: 22,
      fontWeight: "800",
      marginTop: 12,
    },
    email: { color: "#fff", fontSize: 13, marginTop: 4, opacity: 0.9 },
    statsRow: {
      flexDirection: "row",
      gap: 12,
      marginHorizontal: 20,
      marginTop: -18,
      marginBottom: 8,
    },
    statCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 16,
      paddingVertical: 14,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: colors.cardShadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 10,
      elevation: 4,
    },
    statValue: { color: colors.accentText, fontSize: 22, fontWeight: "900" },
    statLabel: { color: colors.secondaryText, fontSize: 12, marginTop: 4 },
    section: { paddingHorizontal: 20, marginTop: 16 },
    sectionTitle: {
      color: colors.heading,
      fontSize: 14,
      fontWeight: "800",
      marginBottom: 10,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    option: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 14,
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 8,
      paddingHorizontal: 14,
      paddingVertical: 14,
      borderColor: colors.border,
      borderWidth: 1,
    },
    optionText: {
      color: colors.heading,
      fontSize: 15,
      fontWeight: "600",
      flexShrink: 1,
      flexWrap: "wrap",
    },
    optionArrow: { color: colors.secondaryText, fontSize: 18 },
    organizerButton: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: 14,
      borderWidth: 1,
      paddingVertical: 14,
    },
    organizerButtonText: {
      color: colors.accent,
      fontSize: 14,
      fontWeight: "700",
    },
    eventManagementActions: {
      gap: 10,
      marginHorizontal: 20,
      marginTop: 20,
    },
    scanButton: {
      alignItems: "center",
      backgroundColor: colors.accent,
      borderRadius: 14,
      paddingVertical: 14,
    },
    scanButtonText: { color: "#fff", fontSize: 14, fontWeight: "700" },
    logoutButton: {
      alignItems: "center",
      backgroundColor: colors.dangerSoft,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      marginHorizontal: 20,
      marginTop: 12,
      paddingVertical: 14,
    },
    logoutText: { color: colors.danger, fontSize: 15, fontWeight: "700" },
  });
