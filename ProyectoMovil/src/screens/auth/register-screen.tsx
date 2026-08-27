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
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { AuthField } from "@/components/auth-field";
import { EventDateTimeField } from "@/components/event-datetime-field";
import { FormFieldError } from "@/components/form-field-error";
import { Logo } from "@/components/logo";
import { PhotoBand } from "@/components/photo-band";
import { Fuente, Glyph, Space, Type } from "@/constants/theme";
import { useAppColors, useAppTheme } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { useToast } from "@/src/context/toast-context";
import type { RegistrationProfile } from "@/src/types";
import {
  EDAD_MINIMA,
  MIN_PASSWORD_LENGTH,
  type RegisterFormErrors,
  validateRegisterForm,
} from "@/src/utils/auth-form-validation";
import { formatStorageDate } from "@/src/utils/event-helpers";
import {
  getFirstErrorMessage,
  hasFieldErrors,
} from "@/src/utils/form-validation-helpers";

const MAX_FOTOS = 5;

/** Ultima fecha de nacimiento admisible: hoy menos la edad minima. */
function fechaMaximaNacimiento(): Date {
  const tope = new Date();
  tope.setFullYear(tope.getFullYear() - EDAD_MINIMA);
  return tope;
}

/** Lo que gana cada perfil, para que la eleccion no sea a ciegas. */
const VENTAJAS: Record<RegistrationProfile, string[]> = {
  cliente: [
    "Compra entradas con QR",
    "Guarda tus eventos favoritos",
    "Recibe tus entradas al instante",
  ],
  organizador: [
    "Publica y vende tus eventos",
    "Valida el acceso escaneando QR",
    "Consulta ventas y asistentes",
  ],
};

export function RegisterScreen() {
  const colors = useAppColors();
  const { effectiveMode } = useAppTheme();
  const styles = getStyles(colors, effectiveMode === "dark");
  const insets = useSafeAreaInsets();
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
  const [birthDate, setBirthDate] = useState<Date | null>(null);
  const [city, setCity] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [venueName, setVenueName] = useState("");
  const [eventTypes, setEventTypes] = useState("");
  const [ruc, setRuc] = useState("");
  const [venueAddress, setVenueAddress] = useState("");
  const [venueLink, setVenueLink] = useState("");
  const [venuePhotos, setVenuePhotos] = useState<string[]>([]);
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
      // Sin fecha se manda cadena vacia y el validador la rechaza, en vez de
      // inventar una fecha por defecto que el usuario nunca eligio.
      birthDate: birthDate ? formatStorageDate(birthDate) : "",
      city,
      acceptedTerms,
      venueName,
      eventTypes,
      ruc,
      venueAddress,
      venueLink,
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
        "Revisaremos los datos de tu local antes de habilitarte para publicar eventos. " +
          "Mientras tanto ya puedes explorar y comprar entradas.",
      );
    } else {
      showToast(
        `¡Bienvenido, ${name.trim()}! Tu cuenta fue creada.`,
        "success",
      );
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
      <SafeAreaView style={styles.container} edges={["left", "right"]}>
        {/* La fotografia sigue del acceso: entrar y registrarse son la misma
            accion y no deben parecer dos aplicaciones distintas. */}
        <PhotoBand variante="acceso" />

        <ScrollView
          contentContainerStyle={styles.chooserContent}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[styles.chooserHero, { paddingTop: insets.top + Space.lg }]}
          >
            <Logo variant="sobreColor" />

            <BarraPaso paso={1} total={2} styles={styles} />

            <Text style={styles.chooserTitle}>¿Qué te trae por aquí?</Text>
            <Text style={styles.chooserSubtitle}>
              Elige cómo quieres usar la app. Podrás cambiarlo más adelante
              escribiéndonos.
            </Text>
          </View>

          <View style={styles.chooserBody}>
            <ChoiceCard
              kicker="ASISTIR"
              title="Quiero ir a eventos"
              description="Explora la agenda de Manta y consigue tus entradas."
              ventajas={VENTAJAS.cliente}
              onPress={() => setProfile("cliente")}
              styles={styles}
            />

            <ChoiceCard
              kicker="ORGANIZAR"
              title="Quiero organizar eventos"
              description="Publica, vende entradas y controla el acceso."
              ventajas={VENTAJAS.organizador}
              nota="Verificamos tu negocio antes de habilitarte."
              onPress={() => setProfile("organizador")}
              styles={styles}
            />

            <Pressable
              onPress={() => router.replace("/login")}
              style={styles.linkWrapper}
            >
              <Text style={styles.linkTextSobreFoto}>
                ¿Ya tienes cuenta?{" "}
                <Text style={styles.linkStrongSobreFoto}>Inicia sesión</Text>
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const esOrganizador = profile === "organizador";

  return (
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      <PhotoBand variante="acceso" />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[styles.formHero, { paddingTop: insets.top + Space.md }]}
          >
            <Pressable onPress={() => setProfile(null)} style={styles.backLink}>
              <Text style={styles.backLinkText}>
                {Glyph.back} Cambiar tipo de cuenta
              </Text>
            </Pressable>

            <Text style={styles.formKicker}>
              {esOrganizador ? "ORGANIZADOR" : "ASISTENTE"}
            </Text>
            <Text style={styles.formTitle}>
              {esOrganizador ? "Cuenta de organizador" : "Crea tu cuenta"}
            </Text>

            <BarraPaso paso={2} total={2} styles={styles} />
          </View>

          <View style={styles.formBody}>
            {esOrganizador ? (
              <View style={styles.notice}>
                <Text style={styles.noticeTitle}> Verificación necesaria</Text>
                <Text style={styles.noticeText}>
                  Para publicar eventos y recibir ingresos validamos que tu
                  negocio existe. Podrás comprar entradas desde el primer
                  momento; publicar queda pendiente hasta que revisemos tus
                  datos.
                </Text>
              </View>
            ) : null}

            <SectionTitle
              title="Tus datos"
              hint="Como aparecerán en tus entradas"
              styles={styles}
            />

            <AuthField
              label="Nombres y apellidos"
              value={name}
              onChangeText={(t) => {
                setName(t);
                clearError("name");
              }}
              placeholder="María Pérez"
              autoCapitalize="words"
              error={errors.name}
            />

            <AuthField
              label="Cédula"
              value={cedula}
              onChangeText={(t) => {
                setCedula(t);
                clearError("cedula");
              }}
              placeholder="1312345678"
              keyboardType="number-pad"
              maxLength={13}
              error={errors.cedula}
              hint="10 dígitos. La usamos para validar tu identidad."
            />

            <EventDateTimeField
              label="Fecha de nacimiento"
              mode="date"
              value={birthDate ?? fechaMaximaNacimiento()}
              maximumDate={fechaMaximaNacimiento()}
              onChange={(d) => {
                setBirthDate(d);
                clearError("birthDate");
              }}
              error={errors.birthDate}
            />
            {!birthDate && !errors.birthDate ? (
              <Text style={styles.fieldHint}>
                Debes tener al menos {EDAD_MINIMA} años.
              </Text>
            ) : null}

            <AuthField
              label="Ciudad"
              value={city}
              onChangeText={(t) => {
                setCity(t);
                clearError("city");
              }}
              placeholder="Manta"
              autoCapitalize="words"
              error={errors.city}
            />

            <AuthField
              label="Celular"
              value={celular}
              onChangeText={(t) => {
                setCelular(t);
                clearError("celular");
              }}
              placeholder="0991234567"
              keyboardType="phone-pad"
              maxLength={10}
              error={errors.celular}
              hint="Te avisaremos aquí de cambios en tus eventos."
            />

            <AuthField
              label="Correo electrónico"
              value={email}
              onChangeText={(t) => {
                setEmail(t);
                clearError("email");
              }}
              placeholder="tu@email.com"
              keyboardType="email-address"
              error={errors.email}
            />
            {esOrganizador ? (
              <>
                <SectionTitle
                  title="Tu local"
                  hint="Lo que revisaremos para aprobarte"
                  styles={styles}
                />

                <AuthField
                  label="Nombre del local o empresa"
                  value={venueName}
                  onChangeText={(t) => {
                    setVenueName(t);
                    clearError("venueName");
                  }}
                  placeholder="Bar El Faro"
                  autoCapitalize="words"
                  error={errors.venueName}
                />

                <AuthField
                  label="RUC"
                  value={ruc}
                  onChangeText={(t) => {
                    setRuc(t);
                    clearError("ruc");
                  }}
                  placeholder="1312345678001"
                  keyboardType="number-pad"
                  maxLength={13}
                  error={errors.ruc}
                  hint="13 dígitos, termina en 001. Necesario para facturar."
                />

                <AuthField
                  label="Dirección del local"
                  value={venueAddress}
                  onChangeText={(t) => {
                    setVenueAddress(t);
                    clearError("venueAddress");
                  }}
                  placeholder="Malecón Escénico, local 12"
                  autoCapitalize="sentences"
                  error={errors.venueAddress}
                />

                <AuthField
                  label="Tipo de eventos"
                  value={eventTypes}
                  onChangeText={(t) => {
                    setEventTypes(t);
                    clearError("eventTypes");
                  }}
                  placeholder="Conciertos, fiestas temáticas..."
                  autoCapitalize="sentences"
                  error={errors.eventTypes}
                />

                <AuthField
                  label="Web o red social"
                  value={venueLink}
                  onChangeText={setVenueLink}
                  placeholder="instagram.com/tulocal"
                  optional
                  error={errors.venueLink}
                  hint="Nos ayuda a verificarte más rápido."
                />

                <View style={styles.photosBlock}>
                  <View style={styles.labelRow}>
                    <Text style={styles.fieldLabel}> Fotos del local</Text>
                    <Text style={styles.counter}>
                      {venuePhotos.length}/{MAX_FOTOS}
                    </Text>
                  </View>
                  <Text style={styles.fieldHint}>
                    Al menos una. Sirven para comprobar que el sitio existe.
                  </Text>

                  <View style={styles.photoGrid}>
                    {venuePhotos.map((uri) => (
                      <View key={uri} style={styles.photoWrapper}>
                        <Image source={{ uri }} style={styles.photo} />
                        <Pressable
                          onPress={() => removePhoto(uri)}
                          style={styles.photoRemove}
                          hitSlop={6}
                          accessibilityRole="button"
                          accessibilityLabel="Quitar foto"
                        >
                          <Text style={styles.photoRemoveText}>
                            {Glyph.close}
                          </Text>
                        </Pressable>
                      </View>
                    ))}

                    {venuePhotos.length < MAX_FOTOS ? (
                      <Pressable
                        onPress={pickPhotos}
                        style={styles.photoAdd}
                        accessibilityRole="button"
                        accessibilityLabel="Anadir fotos del local"
                      >
                        <Text style={styles.photoAddEmoji}></Text>
                        <Text style={styles.photoAddText}>Añadir</Text>
                      </Pressable>
                    ) : null}
                  </View>
                  {errors.venuePhotos ? (
                    <FormFieldError message={errors.venuePhotos} />
                  ) : null}
                </View>
              </>
            ) : null}

            <SectionTitle
              title="Seguridad"
              hint="Para entrar a tu cuenta"
              styles={styles}
            />

            <AuthField
              label="Contraseña"
              value={password}
              onChangeText={(t) => {
                setPassword(t);
                clearError("password");
              }}
              placeholder={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`}
              secure
              error={errors.password}
            />

            <AuthField
              label="Repite la contraseña"
              value={confirmPassword}
              onChangeText={(t) => {
                setConfirmPassword(t);
                clearError("confirmPassword");
              }}
              placeholder="Debe coincidir con la anterior"
              secure
              error={errors.confirmPassword}
            />

            <Pressable
              onPress={() => {
                setAcceptedTerms((actual) => !actual);
                clearError("acceptedTerms");
              }}
              style={styles.termsRow}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: acceptedTerms }}
            >
              <View
                style={[styles.checkbox, acceptedTerms && styles.checkboxOn]}
              >
                {acceptedTerms ? (
                  <Text style={styles.checkboxMark}>{Glyph.check}</Text>
                ) : null}
              </View>
              <Text style={styles.termsText}>
                Acepto los términos de uso y la política de privacidad de
                Evenfonic.
              </Text>
            </Pressable>
            {errors.acceptedTerms ? (
              <FormFieldError message={errors.acceptedTerms} />
            ) : null}

            {errors.form ? <FormFieldError message={errors.form} /> : null}

            <Pressable
              onPress={handleRegister}
              disabled={submitting}
              style={[styles.submit, submitting && styles.submitDisabled]}
              accessibilityRole="button"
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>
                  {esOrganizador ? "Enviar solicitud" : "Crear mi cuenta"}{" "}
                  {Glyph.arrow}
                </Text>
              )}
            </Pressable>

            <Pressable
              onPress={() => router.replace("/login")}
              style={styles.linkWrapper}
            >
              <Text style={styles.linkText}>
                ¿Ya tienes cuenta?{" "}
                <Text style={styles.linkStrong}>Inicia sesión</Text>
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Tarjeta de eleccion de perfil. */
function ChoiceCard({
  kicker,
  title,
  description,
  ventajas,
  nota,
  onPress,
  styles,
}: {
  kicker: string;
  title: string;
  description: string;
  ventajas: string[];
  nota?: string;
  onPress: () => void;
  styles: ReturnType<typeof getStyles>;
}) {
  return (
    <Pressable
      style={styles.choiceCard}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <View style={styles.choiceHead}>
        <View style={styles.choiceHeadText}>
          <Text style={styles.choiceKicker}>{kicker}</Text>
          <Text style={styles.choiceTitle}>{title}</Text>
        </View>
        <Text style={styles.choiceChevron}>{Glyph.chevron}</Text>
      </View>

      <Text style={styles.choiceText}>{description}</Text>

      <View style={styles.ventajas}>
        {ventajas.map((ventaja) => (
          <Text key={ventaja} style={styles.ventaja}>
            {Glyph.check} {ventaja}
          </Text>
        ))}
      </View>
      {nota ? <Text style={styles.choiceNota}>{nota}</Text> : null}
    </Pressable>
  );
}

/** Cabecera de bloque dentro del formulario. */
/**
 * Barra de paso.
 *
 * Con dos pasos podria parecer poco, pero su trabajo no es medir: es avisar de
 * que esto tiene final. La queja del registro largo era justo no saber cuanto
 * queda.
 */
function BarraPaso({
  paso,
  total,
  styles,
}: {
  paso: number;
  total: number;
  styles: ReturnType<typeof getStyles>;
}) {
  return (
    <View style={styles.barraPaso} accessible accessibilityRole="progressbar">
      <View style={styles.barraPasoFila}>
        <Text style={styles.barraPasoTexto}>CREAR CUENTA</Text>
        <Text style={styles.barraPasoTexto}>
          Paso {paso} de {total}
        </Text>
      </View>
      <View style={styles.barraPasoPista}>
        <View
          style={[
            styles.barraPasoAvance,
            { width: `${Math.round((paso / total) * 100)}%` },
          ]}
        />
      </View>
    </View>
  );
}

function SectionTitle({
  title,
  hint,
  styles,
}: {
  title: string;
  hint: string;
  styles: ReturnType<typeof getStyles>;
}) {
  return (
    <View style={styles.sectionTitle}>
      <Text style={styles.sectionTitleText}>{title}</Text>
      <Text style={styles.sectionTitleHint}>{hint}</Text>
    </View>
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
      backgroundColor: "transparent",
    },

    /** Halo tenue que rompe el plano del degradado. */

    // --- Eleccion de perfil ---
    chooserContent: { paddingBottom: Space.xl },
    chooserHero: {
      paddingHorizontal: Space.lg,
      paddingBottom: Space.lg,
    },
    chooserTitle: {
      ...Type.display,
      color: "#FFFFFF",
      marginTop: Space.xs,
    },
    chooserSubtitle: {
      ...Type.body,
      color: "#FFFFFF",
      marginTop: Space.sm,
    },
    chooserBody: { paddingHorizontal: Space.lg, paddingTop: Space.lg },

    choiceCard: {
      // Casi opaca: con la fotografia transparentandose, el texto de dentro
      // se ensucia y deja de cumplir.
      backgroundColor: oscuro
        ? "rgba(21,26,34,0.94)"
        : "rgba(255,255,255,0.96)",
      borderRadius: 24,
      padding: Space.lg,
      marginBottom: Space.md,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: "#0B1D28",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.07,
      shadowRadius: 16,
      elevation: 4,
    },
    choiceHead: {
      flexDirection: "row",
      alignItems: "center",
      gap: Space.sm + 4,
    },
    choiceHeadText: { flex: 1, minWidth: 0 },
    choiceKicker: { ...Type.overline, color: colors.accentText },
    choiceTitle: {
      ...Type.title,
      color: colors.heading,
      marginTop: 2,
    },
    choiceChevron: {
      ...Type.title,
      color: colors.secondaryText,
    },
    choiceText: {
      ...Type.body,
      color: colors.secondaryText,
      marginTop: Space.sm + 4,
    },
    ventajas: { marginTop: Space.sm + 4, gap: 5 },
    ventaja: {
      ...Type.caption,
      color: colors.text,
      fontFamily: Fuente.media,
    },
    choiceNota: {
      ...Type.caption,
      color: colors.secondaryText,
      marginTop: Space.sm + 4,
      paddingTop: Space.sm,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },

    // --- Formulario ---
    scrollContent: { paddingBottom: Space.xxl },
    formHero: {
      paddingHorizontal: Space.lg,
      paddingBottom: Space.lg,
    },
    backLink: { alignSelf: "flex-start", paddingVertical: Space.xs },
    backLinkText: {
      ...Type.caption,
      color: "#FFFFFF",
      fontFamily: Fuente.negrita,
    },
    formKicker: {
      ...Type.overline,
      color: "#FFFFFF",
      marginTop: Space.md,
    },
    formTitle: {
      ...Type.display,
      fontSize: 30,
      lineHeight: 35,
      color: "#FFFFFF",
      marginTop: Space.xs,
    },
    /**
     * Hoja del formulario.
     *
     * Opaca a proposito. Con los campos directamente sobre la fotografia
     * quedaban grises y turbios —el mismo fallo que tenia la confirmacion de
     * compra— y un formulario de diez campos asi cansa de verdad.
     */
    formBody: {
      backgroundColor: oscuro
        ? "rgba(21,26,34,0.96)"
        : "rgba(255,255,255,0.97)",
      borderRadius: 30,
      marginHorizontal: Space.md - 4,
      paddingHorizontal: Space.lg,
      paddingTop: Space.lg,
      paddingBottom: Space.lg,
      shadowColor: "#050B14",
      shadowOpacity: 0.28,
      shadowRadius: 30,
      shadowOffset: { width: 0, height: 14 },
      elevation: 12,
    },

    /* --- Barra de paso --- */
    barraPaso: { marginTop: Space.md + 2 },
    barraPasoFila: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: Space.sm,
    },
    barraPasoTexto: {
      ...Type.caption,
      fontSize: 11.5,
      fontFamily: Fuente.negrita,
      letterSpacing: 0.6,
      color: "#FFFFFF",
    },
    barraPasoPista: {
      height: 4,
      borderRadius: 2,
      backgroundColor: "rgba(255,255,255,0.3)",
      overflow: "hidden",
    },
    barraPasoAvance: {
      height: "100%",
      borderRadius: 2,
      backgroundColor: colors.accent,
    },

    /* El enlace del selector cae sobre la foto; el del formulario, no. */
    linkTextSobreFoto: {
      ...Type.caption,
      color: "#FFFFFF",
      textAlign: "center",
    },
    linkStrongSobreFoto: {
      ...Type.caption,
      fontFamily: Fuente.extra,
      color: "#FFFFFF",
    },

    notice: {
      backgroundColor: colors.warningSoft,
      borderRadius: 18,
      padding: Space.md,
      marginBottom: Space.lg,
      borderLeftWidth: 3,
      borderLeftColor: colors.accent,
    },
    noticeTitle: {
      ...Type.bodyStrong,
      color: colors.heading,
      marginBottom: 4,
    },
    noticeText: { ...Type.body, color: colors.text },

    sectionTitle: {
      marginTop: Space.sm,
      marginBottom: Space.md,
      paddingTop: Space.sm,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    sectionTitleText: { ...Type.heading, fontSize: 19, color: colors.heading },
    sectionTitleHint: {
      ...Type.caption,
      color: colors.secondaryText,
      marginTop: 2,
    },

    labelRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 4,
    },
    fieldLabel: {
      ...Type.caption,
      color: colors.heading,
      fontFamily: Fuente.negrita,
    },
    fieldHint: {
      ...Type.caption,
      color: colors.secondaryText,
      marginBottom: Space.sm,
    },
    counter: { ...Type.caption, color: colors.secondaryText },

    photosBlock: { marginBottom: Space.md },
    photoGrid: { flexDirection: "row", flexWrap: "wrap", gap: Space.sm },
    photoWrapper: { position: "relative" },
    photo: {
      width: 82,
      height: 82,
      borderRadius: 14,
      backgroundColor: colors.primarySoft,
    },
    photoRemove: {
      position: "absolute",
      top: -6,
      right: -6,
      width: 24,
      height: 24,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.accent,
    },
    photoRemoveText: {
      color: "#FFFFFF",
      fontSize: 15,
      fontFamily: Fuente.negrita,
      lineHeight: 18,
    },
    photoAdd: {
      width: 82,
      height: 82,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1.5,
      borderStyle: "dashed",
      borderColor: colors.borderStrong,
      backgroundColor: colors.surface,
      gap: 2,
    },
    photoAddEmoji: { fontSize: 20, lineHeight: 24 },
    photoAddText: { ...Type.caption, color: colors.secondaryText },

    termsRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: Space.sm + 2,
      marginTop: Space.xs,
      marginBottom: Space.md,
    },
    checkbox: {
      width: 24,
      height: 24,
      borderRadius: 8,
      borderWidth: 1.5,
      borderColor: colors.borderStrong,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surface,
    },
    checkboxOn: {
      backgroundColor: colors.primaryStrong,
      borderColor: colors.primaryStrong,
    },
    checkboxMark: {
      color: colors.onPrimaryStrong,
      fontSize: 14,
      lineHeight: 17,
      fontFamily: Fuente.extra,
    },
    termsText: { ...Type.body, color: colors.text, flex: 1 },

    submit: {
      backgroundColor: colors.accent,
      borderRadius: 18,
      paddingVertical: Space.md,
      alignItems: "center",
      justifyContent: "center",
      marginTop: Space.sm,
      minHeight: 54,
      shadowColor: colors.accent,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.09,
      shadowRadius: 14,
      elevation: 6,
    },
    submitDisabled: { opacity: 0.6 },
    submitText: {
      ...Type.bodyStrong,
      color: "#FFFFFF",
      fontFamily: Fuente.extra,
    },

    linkWrapper: { paddingVertical: Space.md, alignItems: "center" },
    linkText: { ...Type.body, color: colors.secondaryText },
    linkStrong: { color: colors.accentText, fontFamily: Fuente.extra },
  });
