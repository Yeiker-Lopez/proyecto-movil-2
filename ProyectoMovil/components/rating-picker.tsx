import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAppColors } from "@/src/context/theme-context";
import { Fuente } from "@/constants/theme";

interface RatingPickerProps {
  value: number;
  onChange: (value: number) => void;
  error?: string;
}

export function RatingPicker({ value, onChange, error }: RatingPickerProps) {
  const colors = useAppColors();
  const styles = getStyles(colors, !!error);

  return (
    <View>
      <Text style={styles.label}>Calificación</Text>
      <View style={styles.row}>
        {[1, 2, 3, 4, 5].map((star) => {
          const selected = star <= value;
          return (
            <Pressable
              key={star}
              style={[styles.starButton, selected && styles.starButtonSelected]}
              onPress={() => onChange(star)}
            >
              <Text style={[styles.starText, selected && styles.starTextSelected]}>
                ★
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.hint}>{value} de 5 estrellas</Text>
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
  hasError: boolean,
) =>
  StyleSheet.create({
    label: {
      color: colors.heading,
      fontWeight: "700", fontFamily: Fuente.negrita,
      marginBottom: 8,
    },
    row: {
      flexDirection: "row",
      gap: 8,
      borderWidth: hasError ? 1 : 0,
      borderColor: hasError ? colors.danger : "transparent",
      borderRadius: 12,
      padding: hasError ? 8 : 0,
      backgroundColor: hasError ? colors.dangerSoft : "transparent",
    },
    starButton: {
      width: 42,
      height: 42,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    starButtonSelected: {
      backgroundColor: colors.primaryStrong,
      borderColor: colors.primaryStrong,
    },
    starText: {
      color: colors.secondaryText,
      fontSize: 20,
    },
    starTextSelected: {
      color: colors.onPrimaryStrong,
    },
    hint: {
      color: colors.secondaryText,
      fontSize: 12,
      marginTop: 6,
    },
  });
