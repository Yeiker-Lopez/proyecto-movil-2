import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";

import { Fuente, Space, Type } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";

/**
 * Grupo plegable de ajustes.
 *
 * La cabecera lleva un **resumen del estado** —«Sistema · animaciones
 * activas»— para que muchas veces no haga falta abrirlo. Un acordeon cuyo
 * titulo no dice nada obliga a abrirlos todos para encontrar una cosa.
 */
export function SettingsGroup({
  titulo,
  resumen,
  abierto: abiertoInicial = false,
  children,
}: {
  titulo: string;
  resumen: string;
  abierto?: boolean;
  children: React.ReactNode;
}) {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const [abierto, setAbierto] = useState(abiertoInicial);

  return (
    <View style={styles.grupo}>
      <Pressable
        onPress={() => setAbierto((valor) => !valor)}
        style={[styles.cabecera, abierto && styles.cabeceraAbierta]}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierto }}
      >
        <View style={styles.cabeceraTexto}>
          <Text style={styles.cabeceraTitulo}>{titulo}</Text>
          <Text style={styles.cabeceraResumen}>{resumen}</Text>
        </View>

        <Ionicons
          name={abierto ? "chevron-up" : "chevron-down"}
          size={18}
          color={colors.secondaryText}
        />
      </Pressable>

      {abierto ? <View>{children}</View> : null}
    </View>
  );
}

/** Fila con interruptor. */
export function SettingsSwitch({
  titulo,
  descripcion,
  valor,
  onChange,
}: {
  titulo: string;
  descripcion?: string;
  valor: boolean;
  onChange: (valor: boolean) => void;
}) {
  const colors = useAppColors();
  const styles = getStyles(colors);

  return (
    <View style={styles.fila}>
      <View style={styles.filaTexto}>
        <Text style={styles.filaTitulo}>{titulo}</Text>
        {descripcion ? (
          <Text style={styles.filaDescripcion}>{descripcion}</Text>
        ) : null}
      </View>

      <Switch
        value={valor}
        onValueChange={onChange}
        trackColor={{ false: colors.borderStrong, true: colors.accent }}
        thumbColor="#FFFFFF"
        accessibilityLabel={titulo}
      />
    </View>
  );
}

/** Fila que lleva a otra pantalla, o que muestra un valor elegido. */
export function SettingsLink({
  titulo,
  descripcion,
  valor,
  onPress,
}: {
  titulo: string;
  descripcion?: string;
  valor?: string;
  onPress: () => void;
}) {
  const colors = useAppColors();
  const styles = getStyles(colors);

  return (
    <Pressable style={styles.fila} onPress={onPress} accessibilityRole="button">
      <View style={styles.filaTexto}>
        <Text style={styles.filaTitulo}>{titulo}</Text>
        {descripcion ? (
          <Text style={styles.filaDescripcion}>{descripcion}</Text>
        ) : null}
      </View>

      {valor ? <Text style={styles.filaValor}>{valor}</Text> : null}
      <Ionicons name="chevron-forward" size={17} color={colors.borderStrong} />
    </Pressable>
  );
}

/**
 * Fila de algo que todavia no existe.
 *
 * Se deja a la vista, apagada y con etiqueta, en lugar de esconderla: asi se
 * ve que esta en camino. Lo que **no** se hace es pintar un interruptor que se
 * pueda mover sin que pase nada, que es lo que ensena a desconfiar del resto.
 */
export function SettingsPending({
  titulo,
  descripcion,
}: {
  titulo: string;
  descripcion?: string;
}) {
  const colors = useAppColors();
  const styles = getStyles(colors);

  return (
    <View style={[styles.fila, styles.filaPendiente]}>
      <View style={styles.filaTexto}>
        <Text style={[styles.filaTitulo, styles.filaTituloApagado]}>
          {titulo}
        </Text>
        {descripcion ? (
          <Text style={styles.filaDescripcion}>{descripcion}</Text>
        ) : null}
      </View>

      <Text style={styles.etiqueta}>EN CAMINO</Text>
    </View>
  );
}

/** Selector de una opcion entre pocas. */
export function SettingsSegments<T extends string>({
  opciones,
  valor,
  onChange,
}: {
  opciones: { valor: T; etiqueta: string }[];
  valor: T;
  onChange: (valor: T) => void;
}) {
  const colors = useAppColors();
  const styles = getStyles(colors);

  return (
    <View style={styles.segmentos}>
      {opciones.map((opcion) => {
        const activo = opcion.valor === valor;

        return (
          <Pressable
            key={opcion.valor}
            onPress={() => onChange(opcion.valor)}
            style={[styles.segmento, activo && styles.segmentoActivo]}
            accessibilityRole="button"
            accessibilityState={{ selected: activo }}
          >
            <Text
              style={[
                styles.segmentoTexto,
                activo && styles.segmentoTextoActivo,
              ]}
            >
              {opcion.etiqueta}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    grupo: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
      marginBottom: Space.sm + 2,
    },
    cabecera: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: Space.sm,
      paddingHorizontal: Space.md,
      paddingVertical: Space.md - 1,
    },
    cabeceraAbierta: {
      backgroundColor: colors.surfaceAlt,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    cabeceraTexto: { flex: 1, minWidth: 0 },
    cabeceraTitulo: {
      ...Type.bodyStrong,
      fontSize: 15.5,
      fontFamily: Fuente.extra,
      color: colors.heading,
    },
    cabeceraResumen: {
      ...Type.caption,
      fontSize: 11.5,
      color: colors.secondaryText,
      marginTop: 2,
    },

    fila: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: Space.sm + 2,
      paddingHorizontal: Space.md,
      paddingVertical: Space.sm + 4,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    filaPendiente: { opacity: 1 },
    filaTexto: { flex: 1, minWidth: 0 },
    filaTitulo: { ...Type.body, color: colors.text },
    filaTituloApagado: { color: colors.secondaryText },
    filaDescripcion: {
      ...Type.caption,
      fontSize: 11.5,
      color: colors.secondaryText,
      marginTop: 2,
    },
    filaValor: {
      ...Type.caption,
      fontSize: 13,
      fontFamily: Fuente.negrita,
      color: colors.heading,
    },
    etiqueta: {
      ...Type.overline,
      fontSize: 8.5,
      letterSpacing: 1.2,
      color: colors.warningText,
      backgroundColor: colors.warningSoft,
      borderRadius: 999,
      paddingHorizontal: Space.sm,
      paddingVertical: 3,
      overflow: "hidden",
    },

    segmentos: {
      flexDirection: "row",
      gap: 3,
      backgroundColor: colors.inputBackground,
      borderRadius: 13,
      padding: 3,
      marginHorizontal: Space.md,
      marginBottom: Space.md,
    },
    segmento: {
      flex: 1,
      alignItems: "center",
      paddingVertical: Space.sm,
      borderRadius: 10,
    },
    segmentoActivo: {
      backgroundColor: colors.background,
      shadowColor: "#0A1E32",
      shadowOpacity: 0.12,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 1 },
      elevation: 2,
    },
    segmentoTexto: {
      ...Type.caption,
      fontSize: 12.5,
      fontFamily: Fuente.negrita,
      color: colors.secondaryText,
    },
    segmentoTextoActivo: { color: colors.heading },
  });
