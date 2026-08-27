import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { Fuente, Space, Type } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";
import { formatShortDate } from "@/src/utils/event-helpers";
import type { EventItem } from "@/src/types";

interface Props {
  event: EventItem;
  onPress: () => void;
}

/**
 * Tarjeta grande de la portada: la primera pieza que ve el usuario.
 *
 * La imagen ocupa toda la tarjeta y el texto va encima, sobre un degradado
 * oscuro que baja desde el centro. Ese degradado no es decorativo: sin el, el
 * texto blanco es ilegible sobre las zonas claras de una fotografia, y no se
 * puede saber de antemano como sera la que suba el organizador.
 */
export function FeaturedEventCard({ event, onPress }: Props) {
  const colors = useAppColors();
  const styles = getStyles(colors);

  const gratis = event.price === 0 || event.price === null;
  const precio = gratis ? "GRATIS" : `$${event.price?.toFixed(2)}`;

  return (
    <Pressable
      style={styles.card}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${event.title}. ${precio}`}
    >
      <Image source={{ uri: event.image }} style={styles.imagen} />

      <LinearGradient
        colors={["transparent", "rgba(8,14,22,0.35)", "rgba(8,14,22,0.88)"]}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <View style={styles.pie}>
        <View style={styles.pieTexto}>
          <Text style={styles.titulo} numberOfLines={1}>
            {event.title}
          </Text>
          <Text style={styles.categoria} numberOfLines={1}>
            {event.category}
          </Text>
          <Text style={styles.fecha} numberOfLines={1}>
            {formatShortDate(event.date)} · {event.time}
          </Text>
        </View>

        <View style={styles.precio}>
          <Text style={styles.precioTexto}>{precio}</Text>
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
      height: 210,
      borderRadius: 22,
      overflow: "hidden",
      backgroundColor: colors.primarySoft,
    },
    imagen: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
    pie: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent: "space-between",
      gap: Space.md,
      padding: Space.md + 2,
    },
    pieTexto: { flex: 1, minWidth: 0 },
    titulo: {
      ...Type.title,
      fontFamily: Fuente.extra,
      color: "#FFFFFF",
    },
    categoria: {
      ...Type.caption,
      color: "rgba(255,255,255,0.9)",
      marginTop: 1,
    },
    fecha: {
      ...Type.caption,
      color: "#FFFFFF",
      marginTop: Space.sm,
    },
    /** Etiqueta coral. Es el unico elemento de color de la tarjeta. */
    precio: {
      backgroundColor: colors.accent,
      borderRadius: 10,
      paddingHorizontal: Space.sm + 4,
      paddingVertical: Space.xs + 3,
    },
    precioTexto: {
      ...Type.caption,
      fontFamily: Fuente.extra,
      color: "#FFFFFF",
    },
  });
