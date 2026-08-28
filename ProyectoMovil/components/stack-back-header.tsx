import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Fuente, Space, Type } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";

interface Props {
  title?: string;
  /**
   * Acción alternativa al volver. Por defecto retrocede en la pila; algunas
   * pantallas necesitan salir a otro sitio (por ejemplo, tras una compra).
   */
  onBack?: () => void;
  /** Sobre la banda fotográfica el texto tiene que ir en blanco. */
  sobreFoto?: boolean;
  /**
   * Contenido opcional a la derecha del botón, a su misma altura.
   *
   * Lo usa el detalle de evento para el acceso al organizador: en esa esquina
   * el sitio ya está y no hay que robárselo a nada.
   */
  derecha?: React.ReactNode;
}

/**
 * Cabecera con retroceso.
 *
 * El botón es un **círculo con la flecha**, no un enlace de texto. Un enlace
 * de quince píxeles es un blanco difícil de acertar con el pulgar y no se lee
 * como algo pulsable; el círculo mide 40 puntos, que es el mínimo cómodo, y se
 * reconoce sin leerlo.
 *
 * El título va debajo y grande, igual que en Explorar o Mis entradas, para que
 * las pantallas de dentro no parezcan de otra aplicación.
 */
export function StackBackHeader({
  title,
  onBack,
  sobreFoto = false,
  derecha,
}: Props) {
  const router = useRouter();
  const colors = useAppColors();
  const styles = getStyles(colors);

  return (
    <View style={styles.contenedor}>
      <View style={styles.fila}>
        <Pressable
          onPress={onBack ?? (() => router.back())}
          // El circulo mide 40; el area sensible, 56. La diferencia se nota al
          // usarlo con una mano.
          hitSlop={8}
          style={({ pressed }) => [
            styles.boton,
            sobreFoto && styles.botonSobreFoto,
            pressed && styles.botonPulsado,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Volver"
        >
          <Ionicons
            name="chevron-back"
            size={21}
            color={sobreFoto ? "#FFFFFF" : colors.heading}
          />
        </Pressable>

        {derecha ?? null}
      </View>

      {title ? (
        <Text
          style={[styles.titulo, sobreFoto && styles.tituloSobreFoto]}
          numberOfLines={2}
        >
          {title}
        </Text>
      ) : null}
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    contenedor: { paddingBottom: Space.md - 2 },
    fila: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    boton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: colors.border,
    },
    /** Cristal ahumado: un velo blanco aclararía la foto y hundiría el icono. */
    botonSobreFoto: {
      backgroundColor: "rgba(10,16,26,0.30)",
      borderColor: "rgba(255,255,255,0.32)",
    },
    botonPulsado: { backgroundColor: colors.border },
    titulo: {
      ...Type.display,
      fontSize: 30,
      lineHeight: 35,
      fontFamily: Fuente.extra,
      letterSpacing: -0.9,
      color: colors.heading,
      marginTop: Space.md,
    },
    tituloSobreFoto: { color: "#FFFFFF" },
  });
