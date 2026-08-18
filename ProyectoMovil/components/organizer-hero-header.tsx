import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { Logo } from "@/components/logo";
import { useAppColors } from "@/src/context/theme-context";

interface OrganizerHeroHeaderProps {
  greeting: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}

export function OrganizerHeroHeader({
  greeting,
  title,
  description,
  children,
}: OrganizerHeroHeaderProps) {
  const colors = useAppColors();
  const styles = getStyles(colors);

  return (
    <LinearGradient
      colors={[colors.headerStart, colors.headerEnd]}
      style={styles.hero}
    >
      <View style={styles.topRow}>
        <Logo variant="sobreColor" />
      </View>
      <Text style={styles.greeting}>{greeting}</Text>
      <Text style={styles.heroTitle}>{title}</Text>
      <Text style={styles.heroDescription}>{description}</Text>
      {children}
    </LinearGradient>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    hero: {
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 28,
      borderBottomLeftRadius: 28,
      borderBottomRightRadius: 28,
    },
    topRow: {
      alignItems: "center",
    },
    greeting: {
      color: "#fff",
      fontSize: 16,
      marginTop: 8,
      marginBottom: 4,
    },
    heroTitle: {
      color: "#fff",
      fontSize: 24,
      fontWeight: "800",
      marginBottom: 6,
    },
    heroDescription: {
      color: "#fff",
      fontSize: 14,
      marginBottom: 16,
      lineHeight: 20,
      opacity: 0.9,
    },
  });
