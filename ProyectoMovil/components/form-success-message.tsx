import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { useAppColors, useAppTheme } from "@/src/context/theme-context";
import { Fuente } from "@/constants/theme";

interface FormSuccessMessageProps {
  message?: string;
}

export function FormSuccessMessage({ message }: FormSuccessMessageProps) {
  const colors = useAppColors();
  const { effectiveMode } = useAppTheme();
  const styles = getStyles(colors, effectiveMode);

  if (!message) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.icon}>✓</Text>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
  mode: "light" | "dark",
) =>
  StyleSheet.create({
    container: {
      flexDirection: "row",
      alignItems: "flex-start",
      backgroundColor: colors.successSoft,
      borderColor: colors.success,
      borderWidth: 1,
      borderRadius: 10,
      paddingHorizontal: 10,
      paddingVertical: 8,
      marginBottom: 8,
      gap: 8,
    },
    icon: {
      color: colors.success,
      fontWeight: "900", fontFamily: Fuente.extra,
      fontSize: 13,
      marginTop: 1,
    },
    text: {
      flex: 1,
      color: colors.heading,
      fontSize: 12,
      lineHeight: 18,
      fontWeight: "600", fontFamily: Fuente.semi,
    },
  });
