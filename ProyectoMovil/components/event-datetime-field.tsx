import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import React, { useMemo, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { FormFieldError } from "@/components/form-field-error";
import { useAppColors, useAppTheme } from "@/src/context/theme-context";
import {
  formatDisplayDate,
  formatDisplayTime,
} from "@/src/utils/event-helpers";
import { Fuente } from "@/constants/theme";

type PickerMode = "date" | "time";

interface EventDateTimeFieldProps {
  label: string;
  mode: PickerMode;
  value: Date;
  onChange: (date: Date) => void;
  minimumDate?: Date;
  /** Tope superior. Lo usa la fecha de nacimiento para exigir 18 anos. */
  maximumDate?: Date;
  error?: string;
  icon?: string;
}

export function EventDateTimeField({
  label,
  mode,
  value,
  onChange,
  minimumDate,
  maximumDate,
  error,
  icon: iconoRecibido,
}: EventDateTimeFieldProps) {
  // El valor por defecto se calcula aqui y no en el destructurado: un ternario
  // como default de parametro no lo sabe reordenar el compilador de React, y
  // deja el componente entero sin memoizar.
  const icon = iconoRecibido ?? (mode === "date" ? "Fecha" : "Hora");
  const colors = useAppColors();
  const { effectiveMode } = useAppTheme();
  const styles = useMemo(() => getStyles(colors, !!error), [colors, error]);
  const [visible, setVisible] = useState(false);
  const [draft, setDraft] = useState(value);

  const displayValue =
    mode === "date" ? formatDisplayDate(value) : formatDisplayTime(value);

  const openPicker = () => {
    setDraft(value);
    setVisible(true);
  };

  const closePicker = () => setVisible(false);

  const confirmPicker = () => {
    onChange(draft);
    closePicker();
  };

  const handleChange = (_: DateTimePickerEvent, date?: Date) => {
    if (!date) {
      if (Platform.OS === "android") {
        closePicker();
      }
      return;
    }
    setDraft(date);
    if (Platform.OS === "android") {
      onChange(date);
      closePicker();
    }
  };

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <Pressable style={styles.input} onPress={openPicker}>
        <Text style={styles.icon}>{icon}</Text>
        <Text style={styles.inputText}>{displayValue}</Text>
        <Text style={styles.chevron}>▼</Text>
      </Pressable>
      <FormFieldError message={error} />

      {Platform.OS === "ios" ? (
        <Modal transparent visible={visible} animationType="slide">
          <Pressable style={styles.overlay} onPress={closePicker} />
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Pressable onPress={closePicker} hitSlop={8}>
                <Text style={styles.cancelText}>Cancelar</Text>
              </Pressable>
              <Text style={styles.sheetTitle}>{label}</Text>
              <Pressable onPress={confirmPicker} hitSlop={8}>
                <Text style={styles.doneText}>Listo</Text>
              </Pressable>
            </View>
            <View style={styles.pickerBox}>
              <DateTimePicker
                value={draft}
                mode={mode}
                display="spinner"
                minimumDate={minimumDate}
                maximumDate={maximumDate}
                onChange={handleChange}
                locale="es-EC"
                themeVariant={effectiveMode}
                textColor={colors.heading}
                accentColor={colors.accent}
                style={styles.picker}
              />
            </View>
          </View>
        </Modal>
      ) : (
        visible && (
          <DateTimePicker
            value={draft}
            mode={mode}
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            onChange={handleChange}
            accentColor={colors.accent}
          />
        )
      )}
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
  hasError: boolean,
) =>
  StyleSheet.create({
    wrapper: { marginBottom: 4 },
    label: {
      color: colors.heading,
      fontSize: 13,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
      marginBottom: 6,
    },
    input: {
      backgroundColor: colors.background,
      borderColor: hasError ? colors.danger : colors.border,
      borderRadius: 12,
      borderWidth: 1,
      paddingHorizontal: 12,
      paddingVertical: 12,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    icon: { fontSize: 16 },
    inputText: {
      color: colors.heading,
      fontSize: 15,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
      flex: 1,
    },
    chevron: {
      color: colors.accent,
      fontSize: 10,
      fontWeight: "800",
      fontFamily: Fuente.extra,
    },
    overlay: {
      flex: 1,
      backgroundColor: colors.overlay,
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      paddingBottom: 28,
      borderTopWidth: 1,
      borderColor: colors.border,
    },
    sheetHeader: {
      alignItems: "center",
      borderBottomColor: colors.border,
      borderBottomWidth: 1,
      flexDirection: "row",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingVertical: 14,
      backgroundColor: colors.background,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
    },
    sheetTitle: {
      color: colors.heading,
      fontWeight: "800",
      fontFamily: Fuente.extra,
      fontSize: 15,
    },
    cancelText: {
      color: colors.secondaryText,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
    },
    doneText: {
      color: colors.primaryStrong,
      fontWeight: "800",
      fontFamily: Fuente.extra,
    },
    pickerBox: {
      backgroundColor: colors.background,
      paddingVertical: 8,
    },
    picker: {
      height: 216,
      width: "100%",
    },
  });
