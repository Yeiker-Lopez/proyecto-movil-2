import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { FormFieldError } from "@/components/form-field-error";
import { useAppColors } from "@/src/context/theme-context";
import {
  EVENT_CATEGORIES,
  OTHER_CATEGORY,
} from "@/src/utils/event-helpers";
import { Fuente } from "@/constants/theme";

const predefined = EVENT_CATEGORIES.filter((item) => item !== OTHER_CATEGORY);

interface CategoryPickerProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export function CategoryPicker({ value, onChange, error }: CategoryPickerProps) {
  const colors = useAppColors();
  const styles = getStyles(colors, !!error);
  const isOther = !predefined.includes(value as (typeof predefined)[number]);
  const [showCustom, setShowCustom] = useState(isOther);
  const [customCategory, setCustomCategory] = useState(isOther ? value : "");

  const selectCategory = (category: string) => {
    if (category === OTHER_CATEGORY) {
      setShowCustom(true);
      onChange(customCategory.trim() || OTHER_CATEGORY);
      return;
    }
    setShowCustom(false);
    setCustomCategory("");
    onChange(category);
  };

  return (
    <View>
      <Text style={styles.label}>Tipo de evento</Text>
      <View style={[styles.chipsRow, error ? styles.chipsRowError : null]}>
        {EVENT_CATEGORIES.map((item) => {
          const selected =
            item === OTHER_CATEGORY
              ? showCustom || isOther
              : value === item && !showCustom;
          return (
            <Pressable
              key={item}
              style={[styles.chip, selected && styles.chipSelected]}
              onPress={() => selectCategory(item)}
            >
              <Text
                style={[styles.chipText, selected && styles.chipTextSelected]}
              >
                {item}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {showCustom ? (
        <TextInput
          style={styles.customInput}
          value={customCategory}
          onChangeText={(text) => {
            setCustomCategory(text);
            onChange(text.trim() || OTHER_CATEGORY);
          }}
          placeholder="Describe el tipo de evento"
          placeholderTextColor={colors.secondaryText}
        />
      ) : null}
      <FormFieldError message={error} />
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
      fontSize: 14,
      fontWeight: "700", fontFamily: Fuente.negrita,
      marginBottom: 6,
      marginTop: 4,
    },
    chipsRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      marginBottom: 8,
      borderRadius: 12,
      padding: hasError ? 8 : 0,
      borderWidth: hasError ? 1 : 0,
      borderColor: hasError ? colors.danger : "transparent",
      backgroundColor: hasError ? colors.dangerSoft : "transparent",
    },
    chipsRowError: {},
    chip: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 999,
      paddingHorizontal: 12,
      paddingVertical: 8,
      marginRight: 8,
      marginBottom: 8,
      backgroundColor: colors.surface,
    },
    chipSelected: { backgroundColor: colors.primaryStrong, borderColor: colors.primaryStrong },
    chipText: { color: colors.heading, fontSize: 13 },
    chipTextSelected: { color: colors.onPrimaryStrong },
    customInput: {
      backgroundColor: colors.surface,
      borderColor: hasError ? colors.danger : colors.border,
      borderRadius: 12,
      borderWidth: 1,
      marginBottom: 4,
      paddingHorizontal: 14,
      paddingVertical: 12,
      color: colors.text,
    },
  });
