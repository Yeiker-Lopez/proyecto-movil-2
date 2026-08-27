import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { useAuth } from "@/src/context/auth-context";
import { useAppColors } from "@/src/context/theme-context";
import { Fuente } from "@/constants/theme";

/**
 * Estado de la solicitud del organizador.
 *
 * Se muestra solo mientras la cuenta no esta aprobada. Sin este aviso, el
 * usuario ve un panel vacio y un boton de publicar que devuelve 403 sin
 * entender por que.
 */
export function OrganizerStatusBanner() {
  const { user } = useAuth();
  const colors = useAppColors();
  const styles = getStyles(colors);

  if (!user || user.canPublish) {
    return null;
  }

  if (user.organizerStatus === "pendiente") {
    return (
      <View style={[styles.banner, styles.pending]}>
        <View style={styles.body}>
          <Text style={styles.kicker}> EN REVISIÓN</Text>
          <Text style={styles.title}>Solicitud en revisión</Text>
          <Text style={styles.text}>
            Estamos validando los datos de
            {user.venueName ? ` ${user.venueName}` : " tu local"}. Te avisaremos
            en cuanto puedas publicar eventos. Mientras tanto puedes explorar y
            comprar entradas con normalidad.
          </Text>
        </View>
      </View>
    );
  }

  if (user.organizerStatus === "rechazado") {
    return (
      <View style={[styles.banner, styles.rejected]}>
        <View style={styles.body}>
          <Text style={styles.kicker}> RECHAZADA</Text>
          <Text style={styles.title}>Solicitud rechazada</Text>
          <Text style={styles.text}>
            {user.rejectionReason ??
              "Contacta con soporte para conocer los motivos."}
          </Text>
        </View>
      </View>
    );
  }

  return null;
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    banner: {
      flexDirection: "row",
      gap: 12,
      borderRadius: 16,
      padding: 16,
      marginHorizontal: 20,
      marginTop: 16,
    },
    pending: { backgroundColor: colors.warningSoft },
    rejected: { backgroundColor: colors.dangerSoft },
    body: { flex: 1 },
    /** Rotulo en versalitas: sustituye al icono de estado. */
    kicker: {
      fontSize: 10,
      fontWeight: "800",
      fontFamily: Fuente.extra,
      letterSpacing: 1.8,
      color: colors.secondaryText,
      marginBottom: 4,
    },
    title: {
      color: colors.heading,
      fontWeight: "800",
      fontFamily: Fuente.extra,
      fontSize: 15,
      marginBottom: 4,
    },
    text: { color: colors.text, fontSize: 13, lineHeight: 19 },
  });
