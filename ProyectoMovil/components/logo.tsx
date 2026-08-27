import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { Glyph, Type, Fuente } from "@/constants/theme";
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
 *
 * El punto final en coral es el unico acento de color. Es un caracter, no una
 * figura dibujada: la restriccion de no usar iconografia se mantiene y ademas
 * escala con la tipografia sin desalinearse.
 */
export function Logo({ variant = "auto" }: Props) {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const sobreColor = variant === "sobreColor";

  return (
    <View style={styles.container}>
      <Text
        style={[styles.brand, sobreColor && styles.brandSobreColor]}
        accessibilityRole="header"
      >
        {BRAND_NAME}
        <Text style={[styles.punto, sobreColor && styles.puntoSobreColor]}>
          .
        </Text>
      </Text>

      <Text style={[styles.tagline, sobreColor && styles.taglineSobreColor]}>
        MANTA {Glyph.bullet} ECUADOR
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
    punto: {
      ...Type.title,
      color: colors.accentText,
    },
    // Sobre el degradado el coral pierde contraste, asi que el punto se vuelve
    // el celeste claro de la paleta, que si destaca sobre azul oscuro.
    puntoSobreColor: { color: colors.primary },
    tagline: {
      fontSize: 10,
      fontWeight: "700", fontFamily: Fuente.negrita,
      letterSpacing: 2.4,
      color: colors.secondaryText,
      marginTop: 2,
    },
    // A 10 px el lema es texto pequeno: al 82% de opacidad se quedaba en
    // 3.59:1 sobre el degradado, por debajo del minimo AA.
    taglineSobreColor: { color: "#FFFFFF", opacity: 1 },
  });
