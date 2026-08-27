import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Fuente, Space, Type } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";

type NombreIcono = React.ComponentProps<typeof Ionicons>["name"];

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Icono del disco superior. Por defecto, uno neutro de búsqueda. */
  icon?: NombreIcono;
}

/**
 * Estado vacio de una lista.
 *
 * Compacto a proposito: se cine a su contenido en lugar de reservar una caja
 * alta. Una tarjeta grande y medio vacia hace que la pantalla parezca rota, y
 * era justo el efecto que daba la version anterior.
 */
export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon = "search-outline",
}: EmptyStateProps) {
  const colors = useAppColors();
  const styles = getStyles(colors);

  return (
    <View style={styles.container}>
      <View style={styles.disco}>
        <Ionicons name={icon} size={22} color={colors.primaryStrong} />
      </View>

      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>

      {actionLabel && onAction ? (
        <Pressable style={styles.button} onPress={onAction}>
          <Text style={styles.buttonText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 20,
      paddingHorizontal: Space.lg,
      paddingVertical: Space.xl,
      borderWidth: 1,
      borderColor: colors.border,
    },
    /** Disco suave que ancla la composicion sin pesar. */
    disco: {
      width: 52,
      height: 52,
      borderRadius: 26,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.primarySoft,
      marginBottom: Space.md,
    },
    title: {
      ...Type.bodyStrong,
      fontSize: 17,
      fontFamily: Fuente.extra,
      color: colors.heading,
      textAlign: "center",
    },
    description: {
      ...Type.body,
      color: colors.secondaryText,
      textAlign: "center",
      marginTop: Space.xs,
      // Limita el ancho para que la frase no se estire de borde a borde: una
      // linea muy larga cuesta mas de leer que dos cortas.
      maxWidth: 280,
    },
    button: {
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingHorizontal: Space.xl,
      paddingVertical: Space.sm + 4,
      marginTop: Space.lg,
    },
    buttonText: {
      ...Type.caption,
      fontSize: 14,
      color: "#FFFFFF",
      fontFamily: Fuente.extra,
    },
  });
