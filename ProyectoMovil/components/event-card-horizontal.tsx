import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { Glyph, Space, Type } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";
import type { EventItem } from "@/src/types";

interface Props {
  event: EventItem;
  saved: boolean;
  onPress: () => void;
  onToggleSave: () => void;
  /** Distancia ya formateada, por ejemplo «< 2 km». Opcional. */
  distance?: string;
}

/**
 * Tarjeta de evento de la cuadricula horizontal.
 *
 * Composicion fija: imagen a la izquierda, datos a la derecha. Sin iconos: la
 * etiqueta de guardar es la palabra «Guardar», el separador es un punto medio
 * y la nota se escribe. La jerarquia la marcan el peso y el tamano.
 */
export function EventCardHorizontal({
  event,
  saved,
  onPress,
  onToggleSave,
  distance,
}: Props) {
  const colors = useAppColors();
  const styles = getStyles(colors);

  const precio = event.price === 0 ? "Gratis" : `Desde $${event.price}`;
  const nota = event.rating ? `Nota: ${event.rating.toFixed(1)}` : "Top";

  return (
    <Pressable style={styles.card} onPress={onPress} accessibilityRole="button">
      <View style={styles.imageWrapper}>
        <Image source={{ uri: event.image }} style={styles.image} />
        <Pressable
          onPress={onToggleSave}
          style={styles.saveTag}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={saved ? "Quitar de guardados" : "Guardar evento"}
        >
          <Text style={styles.saveTagText}>
            {saved ? "Guardado" : "Guardar"}
          </Text>
        </Pressable>
      </View>

      <View style={styles.info}>
        <Text style={styles.distance} numberOfLines={1}>
          {distance ? `${distance} ${Glyph.bullet} ` : ""}
          {event.city}
        </Text>

        <Text style={styles.title} numberOfLines={2}>
          {event.title}
        </Text>

        <View style={styles.footer}>
          <Text style={styles.price} numberOfLines={1}>
            {precio}
          </Text>
          <Text style={styles.rating}>{nota}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    card: {
      flexDirection: "row",
      backgroundColor: colors.surface,
      borderRadius: 18,
      padding: Space.sm + 2,
      gap: Space.md - 4,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
    },
    imageWrapper: { position: "relative" },
    image: {
      width: 96,
      height: 96,
      borderRadius: 14,
      backgroundColor: colors.primarySoft,
    },
    /** Etiqueta translucida en la esquina superior derecha de la imagen. */
    saveTag: {
      position: "absolute",
      top: 6,
      right: 6,
      backgroundColor: "rgba(255,255,255,0.82)",
      borderRadius: 999,
      paddingHorizontal: Space.sm,
      paddingVertical: 3,
    },
    saveTagText: {
      fontSize: 10,
      fontWeight: "700",
      color: "#1A1A1A",
      letterSpacing: 0.2,
    },
    info: { flex: 1, justifyContent: "space-between", minWidth: 0 },
    distance: {
      ...Type.caption,
      color: colors.secondaryText,
      letterSpacing: 0.2,
    },
    title: {
      ...Type.bodyStrong,
      color: colors.heading,
      fontWeight: "700",
      marginTop: 2,
    },
    footer: {
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent: "space-between",
      marginTop: Space.sm,
      gap: Space.sm,
    },
    price: {
      ...Type.caption,
      color: colors.text,
      fontWeight: "700",
      flexShrink: 1,
    },
    /** La nota en coral es el unico color fuerte de la tarjeta. */
    rating: {
      ...Type.caption,
      color: colors.accentText,
      fontWeight: "800",
    },
  });
