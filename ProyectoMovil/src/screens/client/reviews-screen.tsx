import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { FormFieldError } from "@/components/form-field-error";
import { FormSuccessMessage } from "@/components/form-success-message";
import { RatingPicker } from "@/components/rating-picker";
import { StackBackHeader } from "@/components/stack-back-header";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { getEventById } from "@/src/services/events-service";
import {
  addReview,
  userCanReviewEvent,
} from "@/src/services/reviews-service";
import {
  type ReviewFormErrors,
  getFirstErrorMessage,
  hasFieldErrors,
  validateReviewForm,
} from "@/src/utils/form-validation-helpers";
import { Fuente } from "@/constants/theme";

export function ReviewsScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const router = useRouter();
  const params = useLocalSearchParams();
  const { user } = useAuth();
  const eventId = (params.eventId as string) ?? (params.id as string) ?? "";
  const [eventTitle, setEventTitle] = useState("");
  const [canReview, setCanReview] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [errors, setErrors] = useState<ReviewFormErrors>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!eventId) {
      setCanReview(false);
      return;
    }

    const event = await getEventById(eventId);
    setEventTitle(event?.title ?? "Evento");

    if (user) {
      setCanReview(await userCanReviewEvent(user.id, eventId));
    } else {
      setCanReview(false);
    }
  }, [eventId, user]);

  useEffect(() => {
    load();
  }, [load]);

  const clearError = (key: keyof ReviewFormErrors) => {
    setErrors((current) => {
      if (!current[key]) {
        return current;
      }
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const submit = async () => {
    if (!eventId) {
      Alert.alert(
        "Evento no encontrado",
        "Abre la reseña desde el detalle de un evento.",
      );
      return;
    }

    if (!user) {
      Alert.alert("Sesión requerida", "Inicia sesión para dejar una reseña.");
      router.replace("/login");
      return;
    }

    const nextErrors = validateReviewForm(rating, comment);
    setErrors(nextErrors);
    setSuccessMessage(null);

    if (hasFieldErrors(nextErrors)) {
      Alert.alert(
        "Revisa tu reseña",
        getFirstErrorMessage(nextErrors) ??
          "Completa la calificación y el comentario antes de enviar.",
      );
      return;
    }

    setSubmitting(true);
    const result = await addReview({
      userId: user.id,
      eventId,
      rating,
      comment,
    });
    setSubmitting(false);

    if (!result.success) {
      setErrors({ form: result.error });
      Alert.alert("No se pudo publicar", result.error);
      return;
    }

    setComment("");
    setRating(5);
    setSuccessMessage("Tu reseña fue publicada correctamente.");
    setCanReview(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StackBackHeader title="Reseña" />
      <ScrollView contentContainerStyle={styles.content}>
        {!eventId ? (
          <FormFieldError message="Selecciona un evento desde su detalle para dejar una reseña." />
        ) : (
          <>
            <Text style={styles.title}>{eventTitle}</Text>
            <Text style={styles.subtitle}>
              Califica el evento y comparte tu experiencia.
            </Text>

            {!user ? (
              <FormFieldError message="Inicia sesión para dejar una reseña." />
            ) : !canReview ? (
              <FormFieldError message="Compra una entrada y asegúrate de no haber reseñado este evento antes." />
            ) : (
              <>
                {successMessage ? (
                  <FormSuccessMessage message={successMessage} />
                ) : null}
                {errors.form ? <FormFieldError message={errors.form} /> : null}

                <RatingPicker
                  value={rating}
                  onChange={(value) => {
                    setRating(value);
                    clearError("rating");
                    clearError("form");
                    setSuccessMessage(null);
                  }}
                  error={errors.rating}
                />
                <FormFieldError message={errors.rating} />

                <TextInput
                  style={[
                    styles.input,
                    styles.textArea,
                    errors.comment && styles.inputError,
                  ]}
                  value={comment}
                  onChangeText={(value) => {
                    setComment(value);
                    clearError("comment");
                    clearError("form");
                    setSuccessMessage(null);
                  }}
                  multiline
                  placeholder="Escribe tu comentario"
                  placeholderTextColor={colors.secondaryText}
                />
                <FormFieldError message={errors.comment} />

                <Pressable
                  style={[
                    styles.submitButton,
                    submitting && styles.submitButtonDisabled,
                  ]}
                  onPress={submit}
                  disabled={submitting}
                >
                  <Text style={styles.submitText}>
                    {submitting ? "Enviando..." : "Enviar reseña"}
                  </Text>
                </Pressable>
              </>
            )}
          </>
        )}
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
    title: {
      color: colors.heading,
      fontSize: 22,
      fontWeight: "800", fontFamily: Fuente.extra,
      marginBottom: 6,
    },
    subtitle: { color: colors.secondaryText, marginBottom: 12 },
    input: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      marginBottom: 4,
      marginTop: 8,
      color: colors.text,
      borderWidth: 1,
      borderColor: colors.border,
    },
    inputError: {
      borderColor: colors.danger,
    },
    textArea: { minHeight: 120, textAlignVertical: "top" },
    submitButton: {
      alignItems: "center",
      backgroundColor: colors.accent,
      borderRadius: 12,
      paddingVertical: 12,
      marginTop: 8,
    },
    submitButtonDisabled: {
      opacity: 0.6,
    },
    submitText: { color: "#fff", fontWeight: "800", fontFamily: Fuente.extra },
  });
