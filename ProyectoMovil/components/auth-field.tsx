import React, { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type TextInputProps,
} from "react-native";

import { FormFieldError } from "@/components/form-field-error";
import { Fuente, Space, Type } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";

interface Props {
  label: string;
  value: string;
  onChangeText: (texto: string) => void;
  placeholder?: string;
  error?: string;
  /** Texto de apoyo bajo el campo. Se oculta cuando hay error. */
  hint?: string;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: TextInputProps["autoCapitalize"];
  maxLength?: number;
  secure?: boolean;
  multiline?: boolean;
  optional?: boolean;
}

/**
 * Campo de texto de las pantallas de sesion.
 *
 * Unifica etiqueta, ayuda, error y el conmutador de la contrasena. Antes cada
 * campo repetia esa estructura a mano y bastaba olvidar un detalle —el borde
 * rojo, o el aviso bajo el campo— para que un error pasara desapercibido.
 *
 * El foco cambia el borde y el fondo: sin esa senal, en un formulario largo
 * cuesta saber en que campo se esta escribiendo.
 */
export function AuthField({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  hint,
  keyboardType,
  autoCapitalize = "none",
  maxLength,
  secure = false,
  multiline = false,
  optional = false,
}: Props) {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const [enfocado, setEnfocado] = useState(false);
  const [visible, setVisible] = useState(false);

  const conError = Boolean(error);

  return (
    <View style={styles.wrapper}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>
          {label}
        </Text>
        {optional ? <Text style={styles.optional}>OPCIONAL</Text> : null}
      </View>

      <View
        style={[
          styles.box,
          enfocado && styles.boxFocused,
          conError && styles.boxError,
          multiline && styles.boxMultiline,
        ]}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.secondaryText}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          maxLength={maxLength}
          multiline={multiline}
          secureTextEntry={secure && !visible}
          onFocus={() => setEnfocado(true)}
          onBlur={() => setEnfocado(false)}
          style={[styles.input, multiline && styles.inputMultiline]}
        />
        {secure ? (
          <Pressable
            onPress={() => setVisible((actual) => !actual)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={
              visible ? "Ocultar contraseña" : "Mostrar contraseña"
            }
          >
            <Text style={styles.eye}>{visible ? "Ocultar" : "Ver"}</Text>
          </Pressable>
        ) : null}
      </View>
      {/* La ayuda desaparece cuando hay error: dos mensajes bajo el mismo campo
          compiten entre si y el que importa es el que bloquea el envio. */}
      {conError ? (
        <FormFieldError message={error} />
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    wrapper: { marginBottom: Space.md },
    labelRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 6,
    },
    label: {
      ...Type.caption,
      color: colors.heading,
      fontFamily: Fuente.negrita,
    },
    optional: {
      ...Type.overline,
      fontSize: 9,
      color: colors.secondaryText,
    },
    box: {
      flexDirection: "row",
      alignItems: "center",
      gap: Space.sm,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 16,
      paddingHorizontal: Space.md,
      minHeight: 52,
    },
    boxFocused: {
      borderColor: colors.primaryStrong,
      backgroundColor: colors.primarySoft,
    },
    boxError: { borderColor: colors.accent },
    boxMultiline: { minHeight: 92, alignItems: "flex-start" },
    input: {
      flex: 1,
      ...Type.bodyStrong,
      fontFamily: Fuente.media,
      color: colors.text,
      paddingVertical: Space.sm + 4,
    },
    inputMultiline: { textAlignVertical: "top" },
    /** Conmutador de la contrasena: una palabra, no un pictograma. */
    eye: {
      ...Type.overline,
      fontSize: 10,
      color: colors.primaryStrong,
    },
    hint: {
      ...Type.caption,
      color: colors.secondaryText,
      marginTop: 5,
      marginLeft: 2,
    },
  });
