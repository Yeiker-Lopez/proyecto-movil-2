import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { Fuente, Space, Type } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";
import { formatShortDate } from "@/src/utils/event-helpers";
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
 * Fila de evento de la cuadricula horizontal.
 *
 * Miniatura a la izquierda, titulo y datos en el centro, etiqueta de precio a
 * la derecha. La etiqueta cambia de tratamiento segun el evento: coral llena
 * cuando es gratis —porque es el gancho— y sobria cuando tiene precio, para
 * que un catalogo de pago no acabe siendo una pared de rojo.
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

  const gratis = event.price === 0 || event.price === null;
  const etiqueta = gratis ? "GRATIS" : `$${event.price?.toFixed(2)}`;

  return (
    <Pressable
      style={styles.card}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${event.title}. ${gratis ? "Entrada libre" : etiqueta}`}
    >
      <Image source={{ uri: event.image }} style={styles.imagen} />

      <View style={styles.info}>
        <Text style={styles.titulo} numberOfLines={1}>
          {event.title}
        </Text>

        <View style={styles.meta}>
          <Text style={styles.fecha} numberOfLines={1}>
            {formatShortDate(event.date)} · {event.time}
          </Text>
        </View>

        <View style={styles.lugarFila}>
          <Ionicons
            name="location-outline"
            size={12}
            color={colors.secondaryText}
          />
          <Text style={styles.lugar} numberOfLines={1}>
            {distance ? `${distance} · ` : ""}
            {event.city}
          </Text>
        </View>
      </View>

      <View style={styles.derecha}>
        <View style={[styles.etiqueta, gratis && styles.etiquetaGratis]}>
          <Text
            style={[styles.etiquetaTexto, gratis && styles.etiquetaTextoGratis]}
          >
            {etiqueta}
          </Text>
        </View>

        <Pressable
          onPress={onToggleSave}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={saved ? "Quitar de guardados" : "Guardar evento"}
        >
          <Ionicons
            name={saved ? "heart" : "heart-outline"}
            size={18}
            color={saved ? colors.accent : colors.secondaryText}
          />
        </Pressable>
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
      alignItems: "center",
      backgroundColor: colors.surfaceAlt,
      borderRadius: 16,
      padding: Space.sm + 2,
      gap: Space.sm + 4,
    },
    imagen: {
      width: 56,
      height: 56,
      borderRadius: 12,
      backgroundColor: colors.primarySoft,
    },
    info: { flex: 1, minWidth: 0 },
    titulo: {
      ...Type.bodyStrong,
      fontSize: 15,
      fontFamily: Fuente.negrita,
      color: colors.heading,
    },
    meta: { marginTop: 3 },
    fecha: { ...Type.caption, fontSize: 11.5, color: colors.secondaryText },
    lugarFila: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      marginTop: 2,
    },
    lugar: {
      ...Type.caption,
      fontSize: 11.5,
      color: colors.secondaryText,
      flexShrink: 1,
    },
    derecha: { alignItems: "center", gap: Space.sm },
    etiqueta: {
      borderRadius: 8,
      paddingHorizontal: Space.sm + 2,
      paddingVertical: Space.xs + 1,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    etiquetaGratis: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },
    etiquetaTexto: {
      ...Type.overline,
      fontSize: 10.5,
      color: colors.heading,
      letterSpacing: 0.2,
    },
    etiquetaTextoGratis: { color: "#FFFFFF", letterSpacing: 0.8 },
  });
