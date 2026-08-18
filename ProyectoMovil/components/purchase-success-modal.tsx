import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { useAppColors } from "@/src/context/theme-context";

interface PurchaseSuccessModalProps {
  visible: boolean;
  eventTitle: string;
  quantity: number;
  total: number;
  code: string;
  onViewTicket: () => void;
  onClose: () => void;
}

export function PurchaseSuccessModal({
  visible,
  eventTitle,
  quantity,
  total,
  code,
  onViewTicket,
  onClose,
}: PurchaseSuccessModalProps) {
  const colors = useAppColors();
  const styles = getStyles(colors);

  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.icon}>✓</Text>
          <Text style={styles.title}>Compra confirmada</Text>
          <Text style={styles.subtitle}>
            Tu entrada quedó guardada en Mis entradas.
          </Text>

          <View style={styles.summary}>
            <Text style={styles.eventTitle}>{eventTitle}</Text>
            <Text style={styles.meta}>
              {quantity} entrada{quantity === 1 ? "" : "s"} • Total ${total}
            </Text>
            <Text style={styles.codeLabel}>Código</Text>
            <Text style={styles.code}>{code}</Text>
          </View>

          <Pressable style={styles.primaryButton} onPress={onViewTicket}>
            <Text style={styles.primaryButtonText}>Ver mi entrada</Text>
          </Pressable>
          <Pressable style={styles.secondaryButton} onPress={onClose}>
            <Text style={styles.secondaryButtonText}>Seguir explorando</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.45)",
      justifyContent: "center",
      padding: 24,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 22,
      padding: 24,
      borderWidth: 1,
      borderColor: colors.border,
    },
    icon: {
      alignSelf: "center",
      fontSize: 36,
      color: colors.success,
      fontWeight: "900",
      marginBottom: 8,
    },
    title: {
      color: colors.heading,
      fontSize: 22,
      fontWeight: "800",
      textAlign: "center",
    },
    subtitle: {
      color: colors.secondaryText,
      fontSize: 14,
      textAlign: "center",
      marginTop: 8,
      lineHeight: 20,
    },
    summary: {
      backgroundColor: colors.background,
      borderRadius: 14,
      padding: 14,
      marginTop: 18,
    },
    eventTitle: {
      color: colors.heading,
      fontWeight: "800",
      fontSize: 15,
    },
    meta: {
      color: colors.secondaryText,
      fontSize: 13,
      marginTop: 4,
    },
    codeLabel: {
      color: colors.secondaryText,
      fontSize: 12,
      marginTop: 12,
      fontWeight: "600",
    },
    code: {
      color: colors.accent,
      fontSize: 16,
      fontWeight: "800",
      marginTop: 4,
      letterSpacing: 0.5,
    },
    primaryButton: {
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingVertical: 14,
      alignItems: "center",
      marginTop: 18,
    },
    primaryButtonText: {
      color: "#fff",
      fontWeight: "800",
      fontSize: 15,
    },
    secondaryButton: {
      paddingVertical: 12,
      alignItems: "center",
      marginTop: 6,
    },
    secondaryButtonText: {
      color: colors.primaryStrong,
      fontWeight: "700",
      fontSize: 14,
    },
  });
