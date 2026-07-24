import { router } from "expo-router";
import React from "react";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { AppColors } from "@/constants/theme";
import { useAuth } from "@/src/context/auth-context";

const menuItems = [
  { label: "Mis eventos", route: "/organizer/dashboard" },
  { label: "Estadísticas", route: "/organizer/stats" },
  { label: "Configuración", route: "/settings" },
];

export function OrganizerProfileScreen() {
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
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
            style={styles.option}
            onPress={() => router.push(item.route as "/organizer/dashboard")}
          >
            <Text style={styles.optionText}>{item.label}</Text>
            <Text style={styles.optionArrow}>›</Text>
          </Pressable>
        ))}

        <Pressable onPress={handleLogout} style={styles.logoutButton}>
          <Text style={styles.logoutText}>Cerrar sesión</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AppColors.background },
  content: { padding: 20, paddingBottom: 32 },
  header: {
    alignItems: "center",
    backgroundColor: AppColors.surface,
    borderRadius: 20,
    padding: 24,
    marginBottom: 16,
  },
  avatar: {
    alignItems: "center",
    backgroundColor: AppColors.accent,
    borderRadius: 999,
    height: 72,
    justifyContent: "center",
    width: 72,
  },
  avatarText: { color: "#fff", fontSize: 24, fontWeight: "800" },
  name: {
    color: AppColors.primary,
    fontSize: 20,
    fontWeight: "700",
    marginTop: 12,
  },
  email: { color: AppColors.secondaryText, fontSize: 13, marginTop: 4 },
  option: {
    alignItems: "center",
    backgroundColor: AppColors.surface,
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  optionText: { color: AppColors.primary, fontSize: 15, fontWeight: "600" },
  optionArrow: { color: AppColors.secondaryText, fontSize: 18 },
  logoutButton: {
    alignItems: "center",
    backgroundColor: "#fde8e4",
    borderRadius: 14,
    marginTop: 12,
    paddingVertical: 14,
  },
  logoutText: { color: AppColors.danger, fontSize: 15, fontWeight: "700" },
});
