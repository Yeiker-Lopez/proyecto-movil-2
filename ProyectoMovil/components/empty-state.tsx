import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAppColors } from "@/src/context/theme-context";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const colors = useAppColors();
  const styles = getStyles(colors);

  return (
    <View style={styles.container}>
      {/* Regla tipografica en lugar de ilustracion: marca el vacio sin dibujo. */}
      <View style={styles.rule} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
      {actionLabel && onAction ? (
        <Pressable style={styles.button} onPress={onAction}>
          <Text style={styles.buttonText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 18,
      padding: 24,
      borderWidth: 1,
      borderColor: colors.border,
    },
    rule: {
      width: 32,
      height: 2,
      borderRadius: 1,
      backgroundColor: colors.borderStrong,
      marginBottom: 14,
    },
    title: {
      color: colors.heading,
      fontSize: 17,
      fontWeight: "800",
      textAlign: "center",
    },
    description: {
      color: colors.secondaryText,
      fontSize: 13,
      lineHeight: 20,
      textAlign: "center",
      marginTop: 8,
    },
    button: {
      marginTop: 16,
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingHorizontal: 18,
      paddingVertical: 12,
    },
    buttonText: { color: "#fff", fontWeight: "800" },
  });
