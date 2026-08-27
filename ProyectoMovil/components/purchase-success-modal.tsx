import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { Fuente, Space, Type } from "@/constants/theme";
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

/**
 * Confirmacion de compra.
 *
 * Se dibuja como un talon de entrada —dos mitades separadas por una
 * perforacion— porque es exactamente lo que el usuario acaba de conseguir. El
 * codigo vive en la mitad de abajo, que es la que se arranca.
 *
 * La tarjeta usa `background` y no `surface`: `surface` es translucido, esta
 * pensado para ir sobre la fotografia de fondo, y sobre el velo oscuro de un
 * modal se mezclaba con el y salia gris. El bloque interior, que si era opaco,
 * quedaba mas claro que la tarjeta que lo contenia.
 */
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
    <Modal
      animationType="fade"
      transparent
      statusBarTranslucent
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.velo}>
        <View style={styles.tarjeta}>
          <View style={styles.disco}>
            <Ionicons name="checkmark" size={30} color={colors.success} />
          </View>

          <Text style={styles.titulo}>Compra confirmada</Text>
          <Text style={styles.subtitulo}>
            Tu entrada quedó guardada en Mis entradas.
          </Text>

          <View style={styles.talon}>
            <View style={styles.talonArriba}>
              <Text style={styles.evento} numberOfLines={2}>
                {eventTitle}
              </Text>
              <Text style={styles.meta}>
                {quantity} entrada{quantity === 1 ? "" : "s"}
                {"  ·  "}
                {total > 0 ? `$${total}` : "Gratis"}
              </Text>
            </View>

            {/* Perforacion: las dos muescas van del color de la tarjeta y
                muerden el borde del talon, que es lo que da la ilusion. */}
            <View style={styles.perforacion}>
              <View style={[styles.muesca, styles.muescaIzquierda]} />
              <View style={styles.linea} />
              <View style={[styles.muesca, styles.muescaDerecha]} />
            </View>

            <View style={styles.talonAbajo}>
              <Text style={styles.codigoRotulo}>CÓDIGO DE ENTRADA</Text>
              <Text style={styles.codigo} selectable>
                {code}
              </Text>
            </View>
          </View>

          <Pressable
            style={styles.botonPrincipal}
            onPress={onViewTicket}
            accessibilityRole="button"
          >
            <Text style={styles.botonPrincipalTexto}>Ver mi entrada</Text>
          </Pressable>

          {/*
            Antes era texto suelto sin fondo ni borde y no se leia como un
            boton. Ahora es una pildora con relleno y contorno propios: misma
            forma que la principal, jerarquia distinta por el color.
          */}
          <Pressable
            style={styles.botonSecundario}
            onPress={onClose}
            accessibilityRole="button"
          >
            <Text style={styles.botonSecundarioTexto}>Seguir explorando</Text>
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
    velo: {
      flex: 1,
      backgroundColor: "rgba(9,13,20,0.55)",
      justifyContent: "center",
      padding: Space.lg,
    },
    tarjeta: {
      // Opaco a proposito: ver la nota del componente.
      backgroundColor: colors.background,
      borderRadius: 26,
      padding: Space.lg,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: "#000",
      shadowOpacity: 0.22,
      shadowRadius: 26,
      shadowOffset: { width: 0, height: 12 },
      elevation: 10,
    },

    disco: {
      alignSelf: "center",
      width: 58,
      height: 58,
      borderRadius: 29,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.successSoft,
      marginBottom: Space.md,
    },
    titulo: {
      ...Type.title,
      fontFamily: Fuente.extra,
      color: colors.heading,
      textAlign: "center",
    },
    subtitulo: {
      ...Type.body,
      color: colors.secondaryText,
      textAlign: "center",
      marginTop: Space.xs + 2,
    },

    talon: {
      marginTop: Space.lg,
      borderRadius: 18,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.border,
    },
    talonArriba: {
      paddingHorizontal: Space.md,
      paddingTop: Space.md,
      paddingBottom: Space.sm + 2,
    },
    talonAbajo: {
      paddingHorizontal: Space.md,
      paddingTop: Space.sm + 2,
      paddingBottom: Space.md,
    },
    evento: {
      ...Type.bodyStrong,
      fontSize: 16,
      fontFamily: Fuente.extra,
      color: colors.heading,
    },
    meta: {
      ...Type.caption,
      color: colors.secondaryText,
      marginTop: Space.xs,
    },

    perforacion: {
      flexDirection: "row",
      alignItems: "center",
    },
    muesca: {
      width: 16,
      height: 16,
      borderRadius: 8,
      backgroundColor: colors.background,
    },
    /** Las muescas se salen del talon para morder su borde. */
    muescaIzquierda: { marginLeft: -9 },
    muescaDerecha: { marginRight: -9 },
    linea: {
      flex: 1,
      borderTopWidth: 1,
      borderStyle: "dashed",
      borderColor: colors.borderStrong,
      marginHorizontal: Space.sm,
    },

    codigoRotulo: {
      ...Type.overline,
      color: colors.secondaryText,
    },
    codigo: {
      fontSize: 21,
      lineHeight: 28,
      fontWeight: "800",
      fontFamily: Fuente.extra,
      color: colors.heading,
      letterSpacing: 1.6,
      marginTop: Space.xs,
    },

    botonPrincipal: {
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingVertical: Space.md - 2,
      alignItems: "center",
      marginTop: Space.lg,
    },
    botonPrincipalTexto: {
      ...Type.bodyStrong,
      fontSize: 15,
      fontFamily: Fuente.extra,
      color: "#FFFFFF",
    },
    botonSecundario: {
      backgroundColor: colors.inputBackground,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      paddingVertical: Space.md - 3,
      alignItems: "center",
      marginTop: Space.sm + 2,
    },
    botonSecundarioTexto: {
      ...Type.bodyStrong,
      fontSize: 15,
      fontFamily: Fuente.negrita,
      color: colors.heading,
    },
  });
