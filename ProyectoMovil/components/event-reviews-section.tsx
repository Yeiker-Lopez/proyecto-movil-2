import React, { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { FormFieldError } from "@/components/form-field-error";
import { FormSuccessMessage } from "@/components/form-success-message";
import { RatingPicker } from "@/components/rating-picker";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { useToast } from "@/src/context/toast-context";
import {
  addReview,
  getReviewsForEvent,
  hasUserReviewedEvent,
  userCanReviewEvent,
} from "@/src/services/reviews-service";
import type { Review } from "@/src/types";
import {
  type ReviewFormErrors,
  hasFieldErrors,
  validateReviewForm,
} from "@/src/utils/form-validation-helpers";
import { Fuente } from "@/constants/theme";

interface EventReviewsSectionProps {
  eventId: string;
}

export function EventReviewsSection({ eventId }: EventReviewsSectionProps) {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const { user } = useAuth();
  const { showToast } = useToast();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [canReview, setCanReview] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [errors, setErrors] = useState<ReviewFormErrors>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setReviews(await getReviewsForEvent(eventId));
    if (user) {
      const reviewed = await hasUserReviewedEvent(user.id, eventId);
      setHasReviewed(reviewed);
      setCanReview(await userCanReviewEvent(user.id, eventId));
    } else {
      setHasReviewed(false);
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

  const submitReview = async () => {
    if (!user) {
      return;
    }

    const nextErrors = validateReviewForm(rating, comment);
    setErrors(nextErrors);
    setSuccessMessage(null);

    if (hasFieldErrors(nextErrors)) {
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
      showToast(result.error, "error");
      return;
    }

    setComment("");
    setRating(5);
    setSuccessMessage("Tu reseña fue publicada correctamente.");
    showToast("Reseña publicada correctamente.", "success");
    load();
  };

  const average =
    reviews.length > 0
      ? (
          reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
        ).toFixed(1)
      : null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Reseñas</Text>
        {average ? (
          <Text style={styles.average}>★ {average} ({reviews.length})</Text>
        ) : (
          <Text style={styles.average}>Sin reseñas</Text>
        )}
      </View>

      {reviews.map((review) => (
        <View key={review.id} style={styles.reviewCard}>
          <Text style={styles.reviewAuthor}>
            {review.userName ?? "Cliente"} • {formatReviewDate(review.createdAt)}
          </Text>
          <Text style={styles.stars}>{"★".repeat(review.rating)}</Text>
          <Text style={styles.reviewText}>{review.comment}</Text>
        </View>
      ))}

      {canReview ? (
        <View style={styles.form}>
          <Text style={styles.formTitle}>Deja tu reseña</Text>

          {successMessage ? <FormSuccessMessage message={successMessage} /> : null}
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
            style={[styles.input, styles.textArea, errors.comment && styles.inputError]}
            value={comment}
            onChangeText={(value) => {
              setComment(value);
              clearError("comment");
              clearError("form");
              setSuccessMessage(null);
            }}
            multiline
            placeholder="Cuéntanos tu experiencia"
            placeholderTextColor={colors.secondaryText}
          />
          <FormFieldError message={errors.comment} />

          <Pressable
            style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
            onPress={submitReview}
            disabled={submitting}
          >
            <Text style={styles.submitText}>
              {submitting ? "Enviando..." : "Enviar reseña"}
            </Text>
          </Pressable>
        </View>
      ) : (
        <Text style={styles.hint}>
          {!user
            ? "Inicia sesión y compra una entrada para dejar tu reseña."
            : hasReviewed
              ? "Ya publicaste una reseña para este evento."
              : "Compra una entrada para dejar una reseña después del evento."}
        </Text>
      )}
    </View>
  );
}

function formatReviewDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("es-EC", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { marginTop: 16 },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 10,
    },
    title: { color: colors.heading, fontSize: 16, fontWeight: "700", fontFamily: Fuente.negrita },
    average: { color: colors.accent, fontWeight: "700", fontFamily: Fuente.negrita, fontSize: 13 },
    reviewCard: {
      backgroundColor: colors.background,
      borderRadius: 12,
      padding: 12,
      marginBottom: 8,
    },
    reviewAuthor: {
      color: colors.secondaryText,
      fontSize: 11,
      fontWeight: "600", fontFamily: Fuente.semi,
      marginBottom: 4,
    },
    stars: { color: colors.accentText, fontWeight: "800", fontFamily: Fuente.extra },
    reviewText: { color: colors.secondaryText, marginTop: 4, lineHeight: 20 },
    form: {
      marginTop: 12,
      backgroundColor: colors.background,
      borderRadius: 14,
      padding: 12,
    },
    formTitle: { color: colors.heading, fontWeight: "700", fontFamily: Fuente.negrita, marginBottom: 8 },
    input: {
      backgroundColor: colors.surface,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 10,
      marginBottom: 4,
      marginTop: 8,
      color: colors.text,
    },
    inputError: {
      borderColor: colors.danger,
    },
    textArea: { minHeight: 90, textAlignVertical: "top" },
    submitButton: {
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingVertical: 12,
      alignItems: "center",
      marginTop: 8,
    },
    submitButtonDisabled: {
      opacity: 0.6,
    },
    submitText: { color: "#fff", fontWeight: "800", fontFamily: Fuente.extra },
    hint: { color: colors.secondaryText, fontSize: 12, marginTop: 8 },
  });
