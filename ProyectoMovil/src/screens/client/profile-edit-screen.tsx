import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { FormFieldError } from "@/components/form-field-error";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { useToast } from "@/src/context/toast-context";
import {
  type ProfileFormErrors,
  validateProfileForm,
} from "@/src/utils/auth-form-validation";
import {
  getFirstErrorMessage,
  hasFieldErrors,
} from "@/src/utils/form-validation-helpers";
import { Fuente } from "@/constants/theme";

export function ProfileEditScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [errors, setErrors] = useState<ProfileFormErrors>({});
  const [saving, setSaving] = useState(false);

  const clearError = (key: keyof ProfileFormErrors) => {
    setErrors((current) => {
      if (!current[key]) {
        return current;
      }
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const handleSave = async () => {
    const nextErrors = validateProfileForm(name, email);
    setErrors(nextErrors);

    if (hasFieldErrors(nextErrors)) {
      Alert.alert(
        "Revisa el formulario",
        getFirstErrorMessage(nextErrors) ??
          "Hay campos pendientes por corregir antes de guardar.",
      );
      return;
    }

    setSaving(true);
    const result = await updateProfile(name, email);
    setSaving(false);

    if (result.success) {
      showToast("Perfil actualizado correctamente.", "success");
      router.back();
      return;
    }

    const serverError =
      result.error ?? "No se pudo actualizar el perfil. Intenta de nuevo.";
    if (serverError.toLowerCase().includes("correo")) {
      setErrors({ email: serverError });
    } else if (serverError.toLowerCase().includes("sesión")) {
      setErrors({ form: serverError });
    } else {
      setErrors({ form: serverError });
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Volver</Text>
        </Pressable>

        <Text style={styles.title}>Mi perfil</Text>
        <Text style={styles.subtitle}>
          Actualiza tu nombre y correo electrónico.
        </Text>

        {errors.form ? <FormFieldError message={errors.form} /> : null}

        <Text style={styles.label}>Nombre completo</Text>
        <TextInput
          style={[styles.input, errors.name && styles.inputError]}
          value={name}
          onChangeText={(value) => {
            setName(value);
            clearError("name");
            clearError("form");
          }}
          placeholder="Tu nombre"
          placeholderTextColor={colors.secondaryText}
        />
        <FormFieldError message={errors.name} />

        <Text style={styles.label}>Correo electrónico</Text>
        <TextInput
          style={[styles.input, errors.email && styles.inputError]}
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            clearError("email");
            clearError("form");
          }}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="tu@email.com"
          placeholderTextColor={colors.secondaryText}
        />
        <FormFieldError message={errors.email} />

        <View style={styles.infoCard}>
          <Text style={styles.infoLabel}>Rol</Text>
          <Text style={styles.infoValue}>
            {user?.role === "organizador" ? "Organizador" : "Cliente"}
          </Text>
        </View>

        <Pressable
          style={styles.saveButton}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.saveText}>
            {saving ? "Guardando..." : "Guardar cambios"}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: "transparent", },
    content: { padding: 20, paddingBottom: 32 },
    backButton: { marginBottom: 12 },
    backText: { color: colors.primaryStrong, fontSize: 15, fontWeight: "600", fontFamily: Fuente.semi },
    title: { color: colors.heading, fontSize: 24, fontWeight: "800", fontFamily: Fuente.extra },
    subtitle: {
      color: colors.secondaryText,
      fontSize: 14,
      marginTop: 6,
      marginBottom: 20,
    },
    label: {
      color: colors.heading,
      fontSize: 14,
      fontWeight: "700", fontFamily: Fuente.negrita,
      marginBottom: 6,
    },
    input: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      color: colors.text,
      marginBottom: 4,
    },
    inputError: {
      borderColor: colors.danger,
    },
    infoCard: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
      marginTop: 10,
      marginBottom: 20,
    },
    infoLabel: { color: colors.secondaryText, fontSize: 12 },
    infoValue: {
      color: colors.heading,
      fontSize: 15,
      fontWeight: "700", fontFamily: Fuente.negrita,
      marginTop: 4,
    },
    saveButton: {
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingVertical: 14,
      alignItems: "center",
    },
    saveText: { color: "#fff", fontWeight: "800", fontFamily: Fuente.extra, fontSize: 15 },
  });
