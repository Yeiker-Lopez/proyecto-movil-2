import { useRouter } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAppColors } from "@/src/context/theme-context";
import { Fuente } from "@/constants/theme";

export function StackBackHeader({ title }: { title?: string }) {
  const router = useRouter();
  const colors = useAppColors();
  const styles = getStyles(colors);

  return (
    <View style={styles.container}>
      <Pressable onPress={() => router.back()} hitSlop={8}>
        <Text style={styles.backText}>← Volver</Text>
      </Pressable>
      {title ? <Text style={styles.title}>{title}</Text> : null}
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: {
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 12,
      backgroundColor: "transparent",
    },
    backText: { color: colors.primaryStrong, fontSize: 15, fontWeight: "700", fontFamily: Fuente.negrita },
    title: {
      color: colors.heading,
      fontSize: 22,
      fontWeight: "800", fontFamily: Fuente.extra,
      marginTop: 8,
    },
  });
