import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { useAppColors } from "@/src/context/theme-context";
import { Fuente } from "@/constants/theme";

interface LoadingStateProps {
  message?: string;
  fullScreen?: boolean;
}

export function LoadingState({
  message = "Cargando...",
  fullScreen = false,
}: LoadingStateProps) {
  const colors = useAppColors();
  const styles = getStyles(colors);

  return (
    <View style={[styles.container, fullScreen && styles.fullScreen]}>
      <ActivityIndicator size="large" color={colors.primaryStrong} />
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 32,
      gap: 12,
    },
    fullScreen: {
      flex: 1,
      minHeight: 200,
    },
    message: {
      color: colors.secondaryText,
      fontSize: 14,
      fontWeight: "600", fontFamily: Fuente.semi,
    },
  });
