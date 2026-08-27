import { useRouter } from "expo-router";
import React from "react";
import { Modal, Pressable, StyleSheet, Text } from "react-native";

import { useAppColors } from "@/src/context/theme-context";
import { Fuente } from "@/constants/theme";

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Que intentaba hacer el usuario. Se usa para explicar el porque. */
  action?: string;
}

/**
 * Aviso de sesion requerida.
 *
 * El invitado explora la aplicacion entera sin cuenta; solo se le pide iniciar
 * sesion en el momento en que intenta algo que necesita identidad. Explicar el
 * motivo en ese instante convierte mucho mejor que un muro de registro al abrir.
 */
export function AuthRequiredModal({ visible, onClose, action }: Props) {
  const router = useRouter();
  const colors = useAppColors();
  const styles = getStyles(colors);

  const irA = (ruta: "/login" | "/register") => {
    onClose();
    router.push(ruta);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      {/* Tocar fuera cierra: un modal sin salida visible frustra. */}
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <Text style={styles.icon}></Text>
          <Text style={styles.kicker}>CUENTA REQUERIDA</Text>
          <Text style={styles.title}>Necesitas una cuenta</Text>
          <Text style={styles.description}>
            {action ?? "Para adquirir tu entrada"}, necesitas iniciar sesión o
            registrarte.
          </Text>

          <Pressable
            style={styles.primaryButton}
            onPress={() => irA("/login")}
            accessibilityRole="button"
          >
            <Text style={styles.primaryButtonText}>Iniciar sesión</Text>
          </Pressable>

          <Pressable
            style={styles.secondaryButton}
            onPress={() => irA("/register")}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryButtonText}>Crear cuenta</Text>
          </Pressable>

          <Pressable
            onPress={onClose}
            hitSlop={8}
            accessibilityRole="button"
            style={styles.dismiss}
          >
            <Text style={styles.dismissText}>Seguir explorando</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: colors.overlay,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 28,
    },
    card: {
      width: "100%",
      maxWidth: 380,
      backgroundColor: colors.surface,
      borderRadius: 24,
      paddingHorizontal: 24,
      paddingVertical: 28,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: colors.cardShadow,
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.09,
      shadowRadius: 24,
      elevation: 6,
    },
    /** Rotulo en versalitas: sustituye al icono que encabezaba el aviso. */
    icon: { fontSize: 38, lineHeight: 44, marginBottom: 8 },
    kicker: {
      fontSize: 11,
      fontWeight: "800",
      fontFamily: Fuente.extra,
      letterSpacing: 2,
      color: colors.accentText,
      marginBottom: 10,
    },
    title: {
      color: colors.heading,
      fontSize: 20,
      fontWeight: "800",
      fontFamily: Fuente.extra,
      marginBottom: 8,
      textAlign: "center",
    },
    description: {
      color: colors.secondaryText,
      fontSize: 14,
      lineHeight: 20,
      textAlign: "center",
      marginBottom: 24,
    },
    primaryButton: {
      width: "100%",
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingVertical: 14,
      alignItems: "center",
      marginBottom: 10,
    },
    primaryButtonText: {
      color: "#fff",
      fontSize: 15,
      fontWeight: "800",
      fontFamily: Fuente.extra,
    },
    secondaryButton: {
      width: "100%",
      backgroundColor: "transparent",
      borderRadius: 999,
      paddingVertical: 13,
      alignItems: "center",
      borderWidth: 1.5,
      borderColor: colors.primaryStrong,
    },
    secondaryButtonText: {
      color: colors.primaryStrong,
      fontSize: 15,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
    },
    dismiss: { marginTop: 18, paddingVertical: 4 },
    dismissText: {
      color: colors.secondaryText,
      fontSize: 13,
      fontWeight: "600",
      fontFamily: Fuente.semi,
    },
  });
