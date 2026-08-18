import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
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
import { useToast } from "@/src/context/toast-context";
import type { RegistrationProfile } from "@/src/types";
import {
  MIN_PASSWORD_LENGTH,
  type RegisterFormErrors,
  validateRegisterForm,
} from "@/src/utils/auth-form-validation";
import {
  getFirstErrorMessage,
  hasFieldErrors,
} from "@/src/utils/form-validation-helpers";

const MAX_FOTOS = 5;

export function RegisterScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const { register, isAuthenticated, isLoading } = useAuth();
  const { showToast } = useToast();

  /** `null` mientras el usuario no ha elegido a que viene. */
  const [profile, setProfile] = useState<RegistrationProfile | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [cedula, setCedula] = useState("");
  const [celular, setCelular] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [venueName, setVenueName] = useState("");
  const [eventTypes, setEventTypes] = useState("");
  const [venuePhotos, setVenuePhotos] = useState<string[]>([]);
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

  const pickPhotos = async () => {
    const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permiso.granted) {
      Alert.alert(
        "Permiso necesario",
        "Necesitamos acceso a tus fotos para verificar tu local.",
      );
      return;
    }

    const restantes = MAX_FOTOS - venuePhotos.length;
    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: restantes,
      quality: 0.7,
    });

    if (resultado.canceled) {
      return;
    }

    clearError("venuePhotos");
    setVenuePhotos((actuales) =>
      [...actuales, ...resultado.assets.map((a) => a.uri)].slice(0, MAX_FOTOS),
    );
  };

  const removePhoto = (uri: string) => {
    setVenuePhotos((actuales) => actuales.filter((u) => u !== uri));
  };

  const handleRegister = async () => {
    if (!profile) {
      return;
    }

    const values = {
      profile,
      name,
      email,
      password,
      confirmPassword,
      cedula,
      celular,
      acceptedTerms,
      venueName,
      eventTypes,
      venuePhotos,
    };
    const nextErrors = validateRegisterForm(values);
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
    const result = await register(values);
    setSubmitting(false);

    if (!result.success) {
      const serverError = result.error ?? "No se pudo crear la cuenta.";
      setErrors(
        serverError.toLowerCase().includes("correo")
          ? { email: serverError }
          : { form: serverError },
      );
      return;
    }

    if (result.pendingReview) {
      Alert.alert(
        "Cuenta creada",
        "Revisaremos los datos de tu local antes de habilitarte para publicar eventos. "
          + "Mientras tanto ya puedes explorar y comprar entradas.",
      );
    } else {
      showToast(`¡Bienvenido, ${name.trim()}! Tu cuenta fue creada.`, "success");
    }

    router.replace("/(tabs)");
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={colors.primaryStrong} />
      </SafeAreaView>
    );
  }

  // Paso 1: a que viene. Se pregunta antes del formulario porque decide que
  // campos hacen falta; mezclarlo todo obligaria al cliente a ver campos de
  // local que no le corresponden.
  if (profile === null) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.inner}>
          <View style={styles.header}>
            <Logo />
            <Text style={styles.logo}>EventsManta</Text>
            <Text style={styles.subtitle}>¿Qué te trae por aquí?</Text>
          </View>

          <Pressable
            style={styles.choiceCard}
            onPress={() => setProfile("cliente")}
            accessibilityRole="button"
          >
            <Text style={styles.choiceKicker}>ASISTIR</Text>
            <Text style={styles.choiceTitle}>Quiero asistir a eventos</Text>
            <Text style={styles.choiceText}>
              Explora la agenda de Manta, compra entradas y guarda tus favoritos.
            </Text>
          </Pressable>

          <Pressable
            style={styles.choiceCard}
            onPress={() => setProfile("organizador")}
            accessibilityRole="button"
          >
            <Text style={styles.choiceKicker}>ORGANIZAR</Text>
            <Text style={styles.choiceTitle}>Quiero organizar eventos</Text>
            <Text style={styles.choiceText}>
              Publica tus eventos, vende entradas y valida el acceso con QR.
            </Text>
          </Pressable>

          <Pressable onPress={() => router.replace("/login")}>
            <Text style={styles.linkText}>
              ¿Ya tienes cuenta? Inicia sesión
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const esOrganizador = profile === "organizador";

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable onPress={() => setProfile(null)} style={styles.backLink}>
            <Text style={styles.backLinkText}>← Cambiar tipo de cuenta</Text>
          </Pressable>

          <Text style={styles.logo}>
            {esOrganizador ? "Cuenta de organizador" : "Crea tu cuenta"}
          </Text>

          {esOrganizador ? (
            <View style={styles.notice}>
              <Text style={styles.noticeTitle}>Verificación necesaria</Text>
              <Text style={styles.noticeText}>
                Para publicar eventos y recibir ingresos necesitamos validar que
                tu negocio existe. Te pediremos los datos del local y algunas
                fotos. Podrás comprar entradas desde el primer momento, pero
                publicar quedará pendiente hasta que revisemos tu solicitud.
              </Text>
            </View>
          ) : null}

          <View style={styles.formCard}>
            {errors.form ? <FormFieldError message={errors.form} /> : null}

            <Text style={styles.label}>Nombres y apellidos</Text>
            <TextInput
              autoCapitalize="words"
              onChangeText={(v) => {
                setName(v);
                clearError("name");
              }}
              placeholder="María Pérez"
              placeholderTextColor={colors.secondaryText}
              style={[styles.input, errors.name && styles.inputError]}
              value={name}
            />
            <FormFieldError message={errors.name} />

            {esOrganizador ? (
              <>
                <Text style={styles.label}>Nombre del local o empresa</Text>
                <TextInput
                  autoCapitalize="words"
                  onChangeText={(v) => {
                    setVenueName(v);
                    clearError("venueName");
                  }}
                  placeholder="Bar El Faro"
                  placeholderTextColor={colors.secondaryText}
                  style={[styles.input, errors.venueName && styles.inputError]}
                  value={venueName}
                />
                <FormFieldError message={errors.venueName} />

                <Text style={styles.label}>Tipo de eventos que manejas</Text>
                <TextInput
                  onChangeText={(v) => {
                    setEventTypes(v);
                    clearError("eventTypes");
                  }}
                  placeholder="Conciertos, fiestas temáticas..."
                  placeholderTextColor={colors.secondaryText}
                  style={[styles.input, errors.eventTypes && styles.inputError]}
                  value={eventTypes}
                />
                <FormFieldError message={errors.eventTypes} />
              </>
            ) : null}

            <Text style={styles.label}>Correo electrónico</Text>
            <TextInput
              autoCapitalize="none"
              keyboardType="email-address"
              onChangeText={(v) => {
                setEmail(v);
                clearError("email");
              }}
              placeholder="tu@email.com"
              placeholderTextColor={colors.secondaryText}
              style={[styles.input, errors.email && styles.inputError]}
              value={email}
            />
            <FormFieldError message={errors.email} />

            <Text style={styles.label}>Número de cédula</Text>
            <TextInput
              keyboardType="number-pad"
              maxLength={13}
              onChangeText={(v) => {
                setCedula(v.replace(/\D/g, ""));
                clearError("cedula");
              }}
              placeholder="1312345678"
              placeholderTextColor={colors.secondaryText}
              style={[styles.input, errors.cedula && styles.inputError]}
              value={cedula}
            />
            <FormFieldError message={errors.cedula} />

            <Text style={styles.label}>Número de celular</Text>
            <TextInput
              keyboardType="phone-pad"
              maxLength={10}
              onChangeText={(v) => {
                setCelular(v.replace(/\D/g, ""));
                clearError("celular");
              }}
              placeholder="0991234567"
              placeholderTextColor={colors.secondaryText}
              style={[styles.input, errors.celular && styles.inputError]}
              value={celular}
            />
            <FormFieldError message={errors.celular} />

            <Text style={styles.label}>Contraseña</Text>
            <View
              style={[
                styles.passwordRow,
                errors.password && styles.inputError,
              ]}
            >
              <TextInput
                autoCapitalize="none"
                onChangeText={(v) => {
                  setPassword(v);
                  clearError("password");
                }}
                placeholder={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`}
                placeholderTextColor={colors.secondaryText}
                secureTextEntry={!showPassword}
                style={styles.passwordInput}
                value={password}
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                style={styles.eyeButton}
                accessibilityLabel={
                  showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                }
              >
                <Text style={styles.eyeText}>{showPassword ? "Ocultar" : "Mostrar"}</Text>
              </Pressable>
            </View>
            <FormFieldError message={errors.password} />

            <Text style={styles.label}>Confirmar contraseña</Text>
            <TextInput
              autoCapitalize="none"
              onChangeText={(v) => {
                setConfirmPassword(v);
                clearError("confirmPassword");
              }}
              placeholder="Repite tu contraseña"
              placeholderTextColor={colors.secondaryText}
              secureTextEntry={!showPassword}
              style={[
                styles.input,
                errors.confirmPassword && styles.inputError,
              ]}
              value={confirmPassword}
            />
            <FormFieldError message={errors.confirmPassword} />

            {esOrganizador ? (
              <>
                <Text style={styles.label}>
                  Fotografías del local ({venuePhotos.length}/{MAX_FOTOS})
                </Text>
                <Text style={styles.helpText}>
                  Sirven para comprobar que el sitio existe. Sin ellas no
                  podemos habilitarte para publicar.
                </Text>

                <View style={styles.photoRow}>
                  {venuePhotos.map((uri) => (
                    <Pressable
                      key={uri}
                      onPress={() => removePhoto(uri)}
                      style={styles.photoWrapper}
                      accessibilityLabel="Quitar fotografía"
                    >
                      <Image source={{ uri }} style={styles.photo} />
                      <View style={styles.photoRemove}>
                        <Text style={styles.photoRemoveText}>✕</Text>
                      </View>
                    </Pressable>
                  ))}

                  {venuePhotos.length < MAX_FOTOS ? (
                    <Pressable
                      onPress={pickPhotos}
                      style={styles.photoAdd}
                      accessibilityRole="button"
                    >
                      <Text style={styles.photoAddIcon}>＋</Text>
                      <Text style={styles.photoAddText}>Añadir</Text>
                    </Pressable>
                  ) : null}
                </View>
                <FormFieldError message={errors.venuePhotos} />
              </>
            ) : null}

            <Pressable
              onPress={() => {
                setAcceptedTerms((v) => !v);
                clearError("acceptedTerms");
              }}
              style={styles.termsRow}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: acceptedTerms }}
            >
              <View
                style={[styles.checkbox, acceptedTerms && styles.checkboxOn]}
              >
                {acceptedTerms ? <Text style={styles.checkMark}>✓</Text> : null}
              </View>
              <Text style={styles.termsText}>
                Acepto los términos y condiciones y la política de privacidad.
              </Text>
            </Pressable>
            <FormFieldError message={errors.acceptedTerms} />

            <Pressable
              disabled={submitting}
              onPress={handleRegister}
              style={[styles.primaryButton, submitting && styles.buttonDisabled]}
              accessibilityRole="button"
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryButtonText}>
                  {esOrganizador ? "Enviar solicitud" : "Crear cuenta"}
                </Text>
              )}
            </Pressable>

            <Pressable onPress={() => router.replace("/login")}>
              <Text style={styles.linkText}>
                ¿Ya tienes cuenta? Inicia sesión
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
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    flex: { flex: 1 },
    inner: {
      flex: 1,
      justifyContent: "center",
      paddingHorizontal: 24,
      paddingVertical: 24,
    },
    scrollContent: { paddingHorizontal: 24, paddingVertical: 24 },
    header: { alignItems: "center", marginBottom: 24 },
    logo: {
      fontSize: 26,
      fontWeight: "800",
      color: colors.heading,
      marginBottom: 8,
      textAlign: "center",
    },
    subtitle: { fontSize: 15, color: colors.secondaryText, textAlign: "center" },
    // Paso 1: eleccion de perfil.
    choiceCard: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      padding: 20,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: colors.cardShadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 10,
      elevation: 3,
    },
    /** Rotulo en versalitas: sustituye al icono que encabezaba la tarjeta. */
    choiceKicker: {
      fontSize: 11,
      fontWeight: "800",
      letterSpacing: 2,
      color: colors.accentText,
      marginBottom: 10,
    },
    choiceTitle: {
      fontSize: 17,
      fontWeight: "800",
      color: colors.heading,
      marginBottom: 6,
    },
    choiceText: { fontSize: 14, color: colors.secondaryText, lineHeight: 20 },
    backLink: { marginBottom: 12 },
    backLinkText: {
      color: colors.primaryStrong,
      fontSize: 14,
      fontWeight: "600",
    },
    // Aviso previo del organizador.
    notice: {
      backgroundColor: colors.primarySoft,
      borderRadius: 16,
      padding: 16,
      marginBottom: 16,
    },
    noticeTitle: {
      color: colors.heading,
      fontWeight: "800",
      marginBottom: 6,
      fontSize: 15,
    },
    noticeText: { color: colors.heading, fontSize: 13, lineHeight: 19 },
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
      marginTop: 10,
    },
    helpText: {
      fontSize: 12,
      color: colors.secondaryText,
      marginBottom: 10,
      lineHeight: 17,
    },
    input: {
      backgroundColor: colors.inputBackground,
      borderColor: colors.borderStrong,
      borderRadius: 12,
      borderWidth: 1,
      color: colors.text,
      marginBottom: 4,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    inputError: { borderColor: colors.danger },
    passwordRow: {
      alignItems: "center",
      backgroundColor: colors.inputBackground,
      borderColor: colors.borderStrong,
      borderRadius: 12,
      borderWidth: 1,
      flexDirection: "row",
      marginBottom: 4,
      paddingHorizontal: 12,
    },
    passwordInput: { color: colors.text, flex: 1, paddingVertical: 12 },
    eyeButton: { paddingHorizontal: 4 },
    eyeText: { fontSize: 18 },
    // Fotos del local.
    photoRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
    photoWrapper: { position: "relative" },
    photo: { width: 76, height: 76, borderRadius: 12 },
    photoRemove: {
      position: "absolute",
      top: -6,
      right: -6,
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: colors.accent,
      alignItems: "center",
      justifyContent: "center",
    },
    photoRemoveText: { color: "#fff", fontSize: 12, fontWeight: "800" },
    photoAdd: {
      width: 76,
      height: 76,
      borderRadius: 12,
      borderWidth: 1.5,
      borderStyle: "dashed",
      borderColor: colors.borderStrong,
      alignItems: "center",
      justifyContent: "center",
    },
    photoAddIcon: { fontSize: 20, color: colors.primaryStrong },
    photoAddText: { fontSize: 11, color: colors.secondaryText, marginTop: 2 },
    // Terminos.
    termsRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      marginTop: 18,
      gap: 10,
    },
    checkbox: {
      width: 22,
      height: 22,
      borderRadius: 6,
      borderWidth: 1.5,
      borderColor: colors.borderStrong,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 1,
    },
    checkboxOn: {
      backgroundColor: colors.primaryStrong,
      borderColor: colors.primaryStrong,
    },
    checkMark: { color: "#fff", fontSize: 13, fontWeight: "900" },
    termsText: {
      flex: 1,
      color: colors.secondaryText,
      fontSize: 13,
      lineHeight: 18,
    },
    primaryButton: {
      alignItems: "center",
      backgroundColor: colors.accent,
      borderRadius: 999,
      marginTop: 18,
      paddingVertical: 15,
    },
    buttonDisabled: { opacity: 0.6 },
    primaryButtonText: { color: "#fff", fontSize: 16, fontWeight: "800" },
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
