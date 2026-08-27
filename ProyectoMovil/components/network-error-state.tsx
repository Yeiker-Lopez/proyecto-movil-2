import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAppColors } from "@/src/context/theme-context";
import { Fuente } from "@/constants/theme";

interface NetworkErrorStateProps {
  message?: string;
  onRetry: () => void;
}

export function NetworkErrorState({
  message = "No pudimos cargar la información. Revisa tu conexión e intenta de nuevo.",
  onRetry,
}: NetworkErrorStateProps) {
  const colors = useAppColors();
  const styles = getStyles(colors);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sin conexión</Text>
      <Text style={styles.message}>{message}</Text>
      <Pressable style={styles.button} onPress={onRetry}>
        <Text style={styles.buttonText}>Reintentar</Text>
      </Pressable>
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: {
      backgroundColor: colors.surface,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 24,
      alignItems: "center",
    },
    title: {
      color: colors.heading,
      fontSize: 17,
      fontWeight: "800", fontFamily: Fuente.extra,
      marginBottom: 8,
    },
    message: {
      color: colors.secondaryText,
      fontSize: 13,
      lineHeight: 20,
      textAlign: "center",
    },
    button: {
      marginTop: 16,
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingHorizontal: 20,
      paddingVertical: 12,
    },
    buttonText: {
      color: "#fff",
      fontWeight: "800", fontFamily: Fuente.extra,
      fontSize: 14,
    },
  });
