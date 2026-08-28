import { router } from "expo-router";
import React from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { OrganizerHeroHeader } from "@/components/organizer-hero-header";
import { useAppColors, useAppTheme } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { Fuente } from "@/constants/theme";

const menuItems = [
  { label: "Mi perfil", action: "profile" },
  // El muro va arriba del todo: es lo que se hace a menudo, y hasta ahora no
  // habia ninguna forma de llegar a el.
  { label: "Publicar en mi muro", action: "publicar" },
  { label: "Ver mi página pública", action: "pagina" },
  { label: "Fotos de mi local", action: "local" },
  { label: "Estadísticas", action: "stats" },
  { label: "Escanear QR", action: "scan" },
  { label: "Asistentes", action: "attendees" },
  { label: "Notificaciones", action: "notifications" },
];

export function OrganizerSettingsScreen() {
  const colors = useAppColors();
  const { effectiveMode, setMode } = useAppTheme();
  const { user, logout } = useAuth();
  const styles = getStyles(colors, effectiveMode);

  const handleMenuPress = (action: string) => {
    switch (action) {
      case "profile":
        router.push("/profile-edit");
        break;
      case "publicar":
        router.push("/organizer/create-publication");
        break;
      case "local":
        router.push("/organizer/venue-photos");
        break;
      case "pagina":
        /*
          Su propia pagina, la misma que ve cualquiera.

          Se abre la publica y no una version «mia» a proposito: asi el
          organizador ve exactamente lo que ve su gente, en vez de una
          aproximacion que puede mentirle.
        */
        if (user) {
          router.push({
            pathname: "/organizer-profile",
            params: { id: user.id },
          });
        }
        break;
      case "stats":
        router.push("/organizer/stats");
        break;
      case "scan":
        router.push("/organizer/scan-qr");
        break;
      case "attendees":
        router.push("/organizer/attendees");
        break;
      case "notifications":
        router.push("/notifications");
        break;
      default:
        break;
    }
  };

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <OrganizerHeroHeader
          greeting={`Hola, ${user?.name ?? "Organizador"}`}
          title="Configuración"
          description="Ajustes de cuenta, herramientas y preferencias."
        />

        <View style={styles.body}>
          <View style={styles.header}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user?.name?.slice(0, 2).toUpperCase() ?? "OR"}
              </Text>
            </View>
            <Text style={styles.name}>{user?.name ?? "Organizador"}</Text>
            <Text style={styles.email}>
              {user?.email ?? "organizador@eventosmanta.com"}
            </Text>
          </View>

          {menuItems.map((item) => (
            <Pressable
              key={item.label}
              onPress={() => handleMenuPress(item.action)}
              style={styles.option}
            >
              <Text style={styles.optionText}>{item.label}</Text>
              <Text style={styles.optionArrow}>›</Text>
            </Pressable>
          ))}

          <View style={styles.themeSection}>
            <Text style={styles.sectionTitle}>Modo de color</Text>
            <Text style={styles.themeDescription}>
              Actual: {effectiveMode === "dark" ? "Oscuro" : "Claro"}
            </Text>
            <View style={styles.themeRow}>
              <Pressable
                style={[
                  styles.themeChip,
                  effectiveMode === "light" && styles.themeChipActive,
                ]}
                onPress={() => setMode("light")}
              >
                <Text
                  style={[
                    styles.themeChipText,
                    effectiveMode === "light" && styles.themeChipTextActive,
                  ]}
                >
                  Claro
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.themeChip,
                  effectiveMode === "dark" && styles.themeChipActive,
                ]}
                onPress={() => setMode("dark")}
              >
                <Text
                  style={[
                    styles.themeChipText,
                    effectiveMode === "dark" && styles.themeChipTextActive,
                  ]}
                >
                  Oscuro
                </Text>
              </Pressable>
              <Pressable
                style={[styles.themeChip, styles.themeChipSystem]}
                onPress={() => setMode("system")}
              >
                <Text style={styles.themeChipText}>Sistema</Text>
              </Pressable>
            </View>
          </View>

          <Pressable onPress={handleLogout} style={styles.logoutButton}>
            <Text style={styles.logoutText}>Cerrar Sesión</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
  mode: "light" | "dark",
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: "transparent", },
    content: { paddingBottom: 100 },
    body: { paddingHorizontal: 20, paddingTop: 8 },
    header: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 20,
      padding: 24,
      marginBottom: 16,
      shadowColor: colors.cardShadow,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.08,
      shadowRadius: 20,
      elevation: 6,
    },
    avatar: {
      alignItems: "center",
      backgroundColor: colors.accent,
      borderRadius: 999,
      height: 72,
      justifyContent: "center",
      width: 72,
    },
    avatarText: { color: "#fff", fontSize: 24, fontWeight: "800", fontFamily: Fuente.extra },
    name: {
      color: colors.heading,
      fontSize: 20,
      fontWeight: "700", fontFamily: Fuente.negrita,
      marginTop: 12,
    },
    email: { color: colors.secondaryText, fontSize: 13, marginTop: 4 },
    option: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 14,
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 10,
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderColor: colors.border,
      borderWidth: 1,
    },
    optionText: { color: colors.heading, fontSize: 15, fontWeight: "600", fontFamily: Fuente.semi },
    optionArrow: { color: colors.secondaryText, fontSize: 18 },
    sectionTitle: {
      color: colors.heading,
      fontSize: 16,
      fontWeight: "700", fontFamily: Fuente.negrita,
      marginBottom: 6,
    },
    themeSection: {
      backgroundColor: colors.surface,
      borderRadius: 18,
      marginTop: 8,
      padding: 18,
      borderColor: colors.border,
      borderWidth: 1,
    },
    themeDescription: {
      color: colors.secondaryText,
      fontSize: 14,
      marginBottom: 12,
    },
    themeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    themeChip: {
      backgroundColor: colors.background,
      borderRadius: 999,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },
    themeChipActive: {
      backgroundColor: colors.primaryStrong,
      borderColor: colors.primaryStrong,
    },
    themeChipSystem: {},
    themeChipText: { color: colors.heading, fontWeight: "700", fontFamily: Fuente.negrita, fontSize: 13 },
    themeChipTextActive: { color: colors.onPrimaryStrong },
    logoutButton: {
      alignItems: "center",
      backgroundColor: colors.dangerSoft,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      marginTop: 20,
      paddingVertical: 14,
    },
    logoutText: { color: colors.danger, fontSize: 15, fontWeight: "700", fontFamily: Fuente.negrita },
  });
