import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { FormFieldError } from "@/components/form-field-error";
import { Logo } from "@/components/logo";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { useToast } from "@/src/context/toast-context";
import {
  type RegisterFormErrors,
  validateRegisterForm,
} from "@/src/utils/auth-form-validation";
import {
  getFirstErrorMessage,
  hasFieldErrors,
} from "@/src/utils/form-validation-helpers";

export function RegisterScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const { register, isAuthenticated, isLoading } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<RegisterFormErrors>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace("/(tabs)");
    }
  }, [isAuthenticated]);

  const clearError = (key: keyof RegisterFormErrors) => {
    setErrors((current) => {
      if (!current[key]) {
        return current;
      }
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const handleRegister = async () => {
    const nextErrors = validateRegisterForm(
      name,
      email,
      password,
      confirmPassword,
    );
    setErrors(nextErrors);

    if (hasFieldErrors(nextErrors)) {
      Alert.alert(
        "Revisa el formulario",
        getFirstErrorMessage(nextErrors) ??
          "Hay campos pendientes por corregir antes de registrarte.",
      );
      return;
    }

    setSubmitting(true);

    const result = await register(name, email, password, confirmPassword);

    if (result.success) {
      showToast(`¡Bienvenido, ${name.trim()}! Tu cuenta fue creada.`, "success");
      router.replace("/(tabs)");
    } else {
      const serverError = result.error ?? "No se pudo crear la cuenta.";
      if (serverError.toLowerCase().includes("correo")) {
        setErrors({ email: serverError });
      } else {
        setErrors({ form: serverError });
      }
    }

    setSubmitting(false);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={colors.accent} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.inner}
      >
        <View style={styles.header}>
          <Logo />
          <Text style={styles.logo}>EventsManta</Text>
          <Text style={styles.subtitle}>
            Regístrate como cliente y empieza a descubrir eventos en Manta.
          </Text>
        </View>

        <View style={styles.formCard}>
          {errors.form ? <FormFieldError message={errors.form} /> : null}

          <Text style={styles.label}>Nombre completo</Text>
          <TextInput
            autoCapitalize="words"
            autoCorrect={false}
            onChangeText={(value) => {
              setName(value);
              clearError("name");
              clearError("form");
            }}
            placeholder="Tu nombre"
            placeholderTextColor={colors.secondaryText}
            style={[styles.input, errors.name && styles.inputError]}
            value={name}
          />
          <FormFieldError message={errors.name} />

          <Text style={styles.label}>Correo electrónico</Text>
          <TextInput
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            keyboardType="email-address"
            onChangeText={(value) => {
              setEmail(value);
              clearError("email");
              clearError("form");
            }}
            placeholder="tu@email.com"
            placeholderTextColor={colors.secondaryText}
            style={[styles.input, errors.email && styles.inputError]}
            value={email}
          />
          <FormFieldError message={errors.email} />

          <Text style={styles.label}>Contraseña</Text>
          <View
            style={[
              styles.passwordRow,
              errors.password && styles.inputError,
            ]}
          >
            <TextInput
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={(value) => {
                setPassword(value);
                clearError("password");
                clearError("form");
              }}
              placeholder="Mínimo 6 caracteres"
              placeholderTextColor={colors.secondaryText}
              secureTextEntry={!showPassword}
              style={styles.passwordInput}
              value={password}
            />
            <Pressable
              onPress={() => setShowPassword((value) => !value)}
              style={styles.eyeButton}
            >
              <Text style={styles.eyeText}>{showPassword ? "🙈" : "👁️"}</Text>
            </Pressable>
          </View>
          <FormFieldError message={errors.password} />

          <Text style={styles.label}>Confirmar contraseña</Text>
          <TextInput
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={(value) => {
              setConfirmPassword(value);
              clearError("confirmPassword");
              clearError("form");
            }}
            placeholder="Repite tu contraseña"
            placeholderTextColor={colors.secondaryText}
            secureTextEntry={!showPassword}
            style={[styles.input, errors.confirmPassword && styles.inputError]}
            value={confirmPassword}
          />
          <FormFieldError message={errors.confirmPassword} />

          <Pressable
            disabled={submitting}
            onPress={handleRegister}
            style={styles.primaryButton}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryButtonText}>Crear Cuenta</Text>
            )}
          </Pressable>

          <Pressable onPress={() => router.back()}>
            <Text style={styles.linkText}>
              ¿Ya tienes cuenta? Inicia sesión
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    inner: {
      flex: 1,
      justifyContent: "center",
      paddingHorizontal: 24,
      paddingVertical: 24,
    },
    header: {
      alignItems: "center",
      marginBottom: 24,
    },
    logo: {
      fontSize: 30,
      fontWeight: "800",
      color: colors.primary,
      marginBottom: 8,
    },
    subtitle: {
      fontSize: 15,
      color: colors.secondaryText,
      textAlign: "center",
    },
    formCard: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      padding: 20,
      shadowColor: colors.cardShadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 10,
      elevation: 3,
    },
    label: {
      fontSize: 14,
      fontWeight: "600",
      color: colors.primary,
      marginBottom: 6,
    },
    input: {
      backgroundColor: colors.inputBackground,
      borderColor: colors.border,
      borderRadius: 12,
      borderWidth: 1,
      color: colors.primary,
      marginBottom: 4,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    inputError: {
      borderColor: colors.danger,
    },
    passwordRow: {
      alignItems: "center",
      backgroundColor: colors.inputBackground,
      borderColor: colors.border,
      borderRadius: 12,
      borderWidth: 1,
      flexDirection: "row",
      marginBottom: 4,
      paddingHorizontal: 12,
    },
    passwordInput: {
      color: colors.primary,
      flex: 1,
      paddingVertical: 12,
    },
    eyeButton: {
      paddingHorizontal: 4,
    },
    eyeText: {
      fontSize: 18,
    },
    primaryButton: {
      alignItems: "center",
      backgroundColor: colors.primary,
      borderRadius: 999,
      marginTop: 12,
      paddingVertical: 14,
    },
    primaryButtonText: {
      color: "#fff",
      fontSize: 16,
      fontWeight: "700",
    },
    linkText: {
      color: colors.accent,
      fontSize: 14,
      fontWeight: "600",
      marginTop: 16,
      textAlign: "center",
    },
    loaderContainer: {
      alignItems: "center",
      backgroundColor: colors.background,
      flex: 1,
      justifyContent: "center",
    },
  });
