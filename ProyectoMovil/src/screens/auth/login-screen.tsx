import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { AssistantOrb } from "@/components/assistant-orb";
import { AuthField } from "@/components/auth-field";
import { FormFieldError } from "@/components/form-field-error";
import { Logo } from "@/components/logo";
import { PhotoBand } from "@/components/photo-band";
import { Fuente, Glyph, Space, Type } from "@/constants/theme";
import { useAppColors, useAppTheme } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import {
  type LoginFormErrors,
  validateLoginForm,
} from "@/src/utils/auth-form-validation";
import { hasFieldErrors } from "@/src/utils/form-validation-helpers";

/**
 * Para que sirve tener cuenta.
 *
 * No es relleno: la app deja explorar y comprar sin cuenta, asi que esta
 * pantalla tiene que recordar que se gana entrando. Antes eran tres vinetas;
 * ahora va en una linea porque el diseno inmersivo vive de dejar respirar la
 * fotografia, y tres renglones de lista la ahogaban.
 */
const PROMESA = "Tus entradas, tus favoritos y tus eventos, en un solo sitio.";

export function LoginScreen() {
  const colors = useAppColors();
  const { effectiveMode } = useAppTheme();
  const styles = getStyles(colors, effectiveMode === "dark");
  const insets = useSafeAreaInsets();
  const { login, isAuthenticated, isLoading, user } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      {/*
        La fotografia ocupa la pantalla entera. El velo que la hace legible va
        cocido en el archivo y esta medido zona por zona: 4.85:1 en el
        logotipo, 4.55:1 en el titular y 5.24:1 en el enlace del pie.
      */}
      <PhotoBand variante="acceso" />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: insets.top + Space.md,
              paddingBottom: insets.bottom + Space.xl,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.identidad}>
            <AssistantOrb size={34} />
            <Logo variant="sobreColor" />
          </View>

          <View style={styles.centro}>
            <Text style={styles.titular}>Todo lo que{"\n"}pasa en Manta</Text>
            <Text style={styles.promesa}>{PROMESA}</Text>

            {/*
              La tarjeta es casi opaca, no un cristal fino. Con la fotografia
              transparentandose los campos quedaban grises y turbios: el mismo
              fallo que tenia la confirmacion de compra.
            */}
            <View style={styles.tarjeta}>
              {errors.form ? <FormFieldError message={errors.form} /> : null}

              <AuthField
                label="Correo electrónico"
                value={email}
                onChangeText={(t) => {
                  setEmail(t);
                  clearError("email");
                  clearError("form");
                }}
                placeholder="tu@email.com"
                keyboardType="email-address"
                error={errors.email}
              />

              <AuthField
                label="Contraseña"
                value={password}
                onChangeText={(t) => {
                  setPassword(t);
                  clearError("password");
                  clearError("form");
                }}
                placeholder="Tu contraseña"
                secure
                error={errors.password}
              />

              <Pressable
                onPress={handleLogin}
                disabled={submitting}
                style={[styles.submit, submitting && styles.submitDisabled]}
                accessibilityRole="button"
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitText}>
                    Iniciar sesión {Glyph.arrow}
                  </Text>
                )}
              </Pressable>

              <Pressable
                onPress={() => router.replace("/register")}
                style={styles.secondary}
                accessibilityRole="button"
              >
                <Text style={styles.secondaryText}>Crear una cuenta nueva</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => router.replace("/(tabs)")}
              style={styles.invitado}
              accessibilityRole="button"
            >
              <Text style={styles.invitadoTexto}>
                Seguir explorando sin cuenta {Glyph.chevron}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
  oscuro: boolean,
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: "transparent" },
    flex: { flex: 1 },
    loaderContainer: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.background,
    },

    content: {
      flexGrow: 1,
      paddingHorizontal: Space.lg,
    },
    identidad: {
      flexDirection: "row",
      alignItems: "center",
      gap: Space.sm + 4,
    },

    /** El bloque central se reparte el hueco que sobra. */
    centro: {
      flex: 1,
      justifyContent: "center",
      paddingVertical: Space.xl,
    },
    /**
     * Blanco fijo, no `colors.heading`: cae sobre la fotografia, y la
     * fotografia no cambia con el tema.
     */
    titular: {
      fontSize: 34,
      lineHeight: 39,
      fontWeight: "800",
      fontFamily: Fuente.extra,
      letterSpacing: -1.2,
      color: "#FFFFFF",
      textAlign: "center",
    },
    promesa: {
      ...Type.body,
      // Blanco puro, no al 90%: el velo de la banda garantiza 4.5:1 para el
      // blanco, y bajar la opacidad a 0.9 lo hunde a 4.00:1.
      color: "#FFFFFF",
      textAlign: "center",
      marginTop: Space.sm + 2,
      marginBottom: Space.lg + 4,
      paddingHorizontal: Space.sm,
    },

    tarjeta: {
      // Casi opaca en los dos temas: ver la nota de arriba.
      backgroundColor: oscuro
        ? "rgba(21,26,34,0.94)"
        : "rgba(255,255,255,0.96)",
      borderRadius: 26,
      borderWidth: 1,
      borderColor: oscuro ? "rgba(255,255,255,0.10)" : "rgba(255,255,255,0.75)",
      padding: Space.lg,
      shadowColor: "#050B14",
      shadowOpacity: 0.3,
      shadowRadius: 30,
      shadowOffset: { width: 0, height: 16 },
      elevation: 12,
    },

    submit: {
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingVertical: Space.md,
      alignItems: "center",
      marginTop: Space.sm + 2,
    },
    submitDisabled: { backgroundColor: colors.borderStrong },
    submitText: {
      ...Type.bodyStrong,
      fontSize: 15.5,
      fontFamily: Fuente.extra,
      color: "#FFFFFF",
    },
    secondary: {
      backgroundColor: colors.inputBackground,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      paddingVertical: Space.md - 3,
      alignItems: "center",
      marginTop: Space.sm + 2,
    },
    secondaryText: {
      ...Type.bodyStrong,
      fontSize: 15,
      fontFamily: Fuente.negrita,
      color: colors.heading,
    },

    invitado: {
      alignSelf: "center",
      paddingVertical: Space.md,
      paddingHorizontal: Space.md,
      marginTop: Space.md,
    },
    invitadoTexto: {
      ...Type.caption,
      fontSize: 13.5,
      fontFamily: Fuente.negrita,
      color: "#FFFFFF",
    },
  });
