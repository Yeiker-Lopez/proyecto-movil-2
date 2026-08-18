import React from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { StackBackHeader } from "@/components/stack-back-header";
import {
  useAppColors,
  useAppTheme,
  type AppThemeMode,
} from "@/src/context/theme-context";

const modeOptions: { value: AppThemeMode; label: string; description: string }[] =
  [
    {
      value: "light",
      label: "Claro",
      description: "Interfaz con colores cálidos claros.",
    },
    {
      value: "dark",
      label: "Oscuro",
      description: "Interfaz con colores oscuros para poca luz.",
    },
    {
      value: "system",
      label: "Sistema",
      description: "Sigue la configuración del dispositivo.",
    },
  ];

export function SettingsScreen() {
  const colors = useAppColors();
  const { mode, effectiveMode, setMode } = useAppTheme();
  const styles = getStyles(colors);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <StackBackHeader title="Configuración" />
        <Text style={styles.subtitle}>
          Modo actual: {effectiveMode === "dark" ? "Oscuro" : "Claro"}
        </Text>

        <Text style={styles.sectionTitle}>Modo de color</Text>
        {modeOptions.map((option) => {
          const selected = mode === option.value;
          return (
            <Pressable
              key={option.value}
              style={[styles.option, selected && styles.optionSelected]}
              onPress={() => setMode(option.value)}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.optionTitle}>{option.label}</Text>
                <Text style={styles.optionDescription}>{option.description}</Text>
              </View>
              {selected ? <Text style={styles.check}>✓</Text> : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: 20, paddingBottom: 32 },
    backButton: { marginBottom: 12 },
    backText: { color: colors.primaryStrong, fontSize: 15, fontWeight: "600" },
    title: { color: colors.heading, fontSize: 24, fontWeight: "800" },
    subtitle: { color: colors.secondaryText, fontSize: 14, marginTop: 6, marginBottom: 20 },
    sectionTitle: {
      color: colors.heading,
      fontSize: 16,
      fontWeight: "700",
      marginBottom: 12,
    },
    option: {
      backgroundColor: colors.surface,
      borderRadius: 14,
      padding: 16,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.border,
      flexDirection: "row",
      alignItems: "center",
    },
    optionSelected: {
      borderColor: colors.primaryStrong,
    },
    optionTitle: { color: colors.heading, fontSize: 15, fontWeight: "700" },
    optionDescription: { color: colors.secondaryText, fontSize: 12, marginTop: 4 },
    check: { color: colors.accent, fontSize: 18, fontWeight: "800", marginLeft: 12 },
  });
