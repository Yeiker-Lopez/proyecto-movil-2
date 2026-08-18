import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { FormFieldError } from "@/components/form-field-error";
import { Logo } from "@/components/logo";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import {
  type LoginFormErrors,
  validateLoginForm,
} from "@/src/utils/auth-form-validation";
import {
  hasFieldErrors,
} from "@/src/utils/form-validation-helpers";

export function LoginScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const { login, isAuthenticated, isLoading, user } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      const role = user?.role;
      if (role === "organizador") {
        router.replace("/organizer");
      } else {
        router.replace("/(tabs)");
      }
    }
  }, [isAuthenticated, user]);

  const clearError = (key: keyof LoginFormErrors) => {
    setErrors((current) => {
      if (!current[key]) {
        return current;
      }
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const handleLogin = async () => {
    const nextErrors = validateLoginForm(email, password);
    setErrors(nextErrors);

    if (hasFieldErrors(nextErrors)) {
      return;
    }

    setSubmitting(true);

    const result = await login(email, password);

    if (!result.success) {
      setErrors({
        form:
          result.error ??
          "Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.",
      });
    }

    setSubmitting(false);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={colors.primaryStrong} />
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
            Tu plataforma para vivir los mejores eventos locales.
          </Text>
        </View>

        <View style={styles.formCard}>
          {errors.form ? <FormFieldError message={errors.form} /> : null}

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
              placeholder="********"
              placeholderTextColor={colors.secondaryText}
              secureTextEntry={!showPassword}
              style={styles.passwordInput}
              value={password}
            />
            <Pressable
              onPress={() => setShowPassword((value) => !value)}
              style={styles.eyeButton}
            >
              <Text style={styles.eyeText}>{showPassword ? "Ocultar" : "Mostrar"}</Text>
            </Pressable>
          </View>
          <FormFieldError message={errors.password} />

          <Pressable
            disabled={submitting}
            onPress={handleLogin}
            style={styles.primaryButton}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryButtonText}>Iniciar Sesión</Text>
            )}
          </Pressable>

          <Pressable onPress={() => router.push("/register")}>
            <Text style={styles.linkText}>¿No tienes cuenta? Regístrate</Text>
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
      fontSize: 34,
      fontWeight: "800",
      color: colors.heading,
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
      color: colors.heading,
      marginBottom: 6,
    },
    input: {
      backgroundColor: colors.inputBackground,
      borderColor: colors.border,
      borderRadius: 12,
      borderWidth: 1,
      color: colors.heading,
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
      color: colors.heading,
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
      backgroundColor: colors.heading,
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
      color: colors.primaryStrong,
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
