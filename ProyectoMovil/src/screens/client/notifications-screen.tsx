import { router } from "expo-router";
import React from "react";
import {
  ScrollView,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/empty-state";
import { StackBackHeader } from "@/components/stack-back-header";
import { useAppColors } from "@/src/context/theme-context";

export function NotificationsScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <StackBackHeader title="Notificaciones" />

        <EmptyState
          title="Próximamente"
          description="Las alertas de eventos y compras estarán disponibles en una próxima versión."
          actionLabel="Volver al inicio"
          onAction={() => router.replace("/(tabs)")}
        />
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
  });
