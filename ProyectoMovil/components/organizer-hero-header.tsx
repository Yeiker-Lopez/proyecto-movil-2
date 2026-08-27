import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { Logo } from "@/components/logo";
import { ModeSwitch } from "@/components/mode-switch";
import { Fuente, Space, Type } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";

interface OrganizerHeroHeaderProps {
  greeting: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}

/**
 * Cabecera de las pantallas del organizador.
 *
 * Sobre superficie blanca, no sobre degradado: el color lo ponen las tarjetas
 * y las etiquetas, de modo que la cabecera no compite con el contenido.
 */
export function OrganizerHeroHeader({
  greeting,
  title,
  description,
  children,
}: OrganizerHeroHeaderProps) {
  const colors = useAppColors();
  const styles = getStyles(colors);

  return (
    <View style={styles.hero}>
      <View style={styles.topRow}>
        <Logo />
      </View>

      {/* Mismo control que en la portada del cliente, en el mismo sitio: el
          cambio de cara se hace siempre igual, se venga de donde se venga. */}
      <View style={styles.interruptor}>
        <ModeSwitch mode="organizar" />
      </View>
      <Text style={styles.greeting}>{greeting}</Text>
      <Text style={styles.heroTitle}>{title}</Text>
      <Text style={styles.heroDescription}>{description}</Text>
      {children}
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    hero: {
      paddingHorizontal: Space.lg,
      paddingTop: Space.sm,
      paddingBottom: Space.lg,
      backgroundColor: colors.surface,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    topRow: { alignItems: "flex-start" },
    interruptor: { marginTop: Space.md },
    greeting: {
      ...Type.caption,
      color: colors.secondaryText,
      marginTop: Space.md,
    },
    heroTitle: {
      ...Type.heading,
      fontFamily: Fuente.extra,
      color: colors.heading,
      marginTop: 2,
    },
    heroDescription: {
      ...Type.body,
      color: colors.secondaryText,
      marginTop: Space.xs,
      marginBottom: Space.md,
    },
  });
