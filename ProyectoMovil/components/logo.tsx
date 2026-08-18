import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { Type } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";
import { BRAND_NAME } from "@/components/brand-splash";

interface Props {
  /**
   * `sobreColor` para cabeceras con degradado, donde el fondo es oscuro y la
   * marca va en blanco. Por defecto se adapta al tema.
   */
  variant?: "auto" | "sobreColor";
}

/**
 * Marca denominativa, sin imagen.
 *
 * Antes era un JPG recortado en circulo. La interfaz es puramente tipografica,
 * asi que la marca tambien: el nombre con el espaciado justo pesa mas que un
 * logotipo improvisado, y ademas se lee igual en cualquier tamano de pantalla.
 */
export function Logo({ variant = "auto" }: Props) {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const sobreColor = variant === "sobreColor";

  return (
    <View style={styles.container}>
      <Text style={[styles.brand, sobreColor && styles.brandSobreColor]}>
        {BRAND_NAME}
      </Text>
      <Text style={[styles.tagline, sobreColor && styles.taglineSobreColor]}>
        MANTA
      </Text>
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { alignItems: "flex-start" },
    brand: {
      ...Type.title,
      color: colors.heading,
      letterSpacing: -0.6,
    },
    brandSobreColor: { color: "#FFFFFF" },
    tagline: {
      fontSize: 10,
      fontWeight: "700",
      letterSpacing: 3,
      color: colors.secondaryText,
      marginTop: 1,
    },
    taglineSobreColor: { color: "rgba(255,255,255,0.82)" },
  });
