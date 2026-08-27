import { getEventById } from "@/src/services/events-service";
import { createTicket } from "@/src/services/tickets-service";
import { useAuth } from "@/src/context/auth-context";
import { usePreferences } from "@/src/context/preferences-context";
import { useAppColors } from "@/src/context/theme-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { EventItem } from "@/src/types";
import { PurchaseSuccessModal } from "@/components/purchase-success-modal";
import { StackBackHeader } from "@/components/stack-back-header";
import { LoadingState } from "@/components/loading-state";
import { FormFieldError } from "@/components/form-field-error";
import { useToast } from "@/src/context/toast-context";
import {
  type PurchaseFormErrors,
  getFirstErrorMessage,
  hasFieldErrors,
  validatePurchaseForm,
} from "@/src/utils/form-validation-helpers";
import { Fuente } from "@/constants/theme";

export function BuyTicketScreen({
  route,
}: {
  route?: { params?: { id?: string } };
}) {
  const router = useRouter();
  const params = useLocalSearchParams();
  const colors = useAppColors();
  const styles = getStyles(colors);
  const { user } = useAuth();
  const { showToast } = useToast();
  const { confirmarCompra } = usePreferences();
  // Sin identificador no se compra nada. Antes caia en "1", asi que entrar sin
  // parametro abria la compra de un evento arbitrario.
  const eventId = (params.id as string) ?? route?.params?.id ?? null;
  const [event, setEvent] = useState<EventItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [errors, setErrors] = useState<PurchaseFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [loadingEvent, setLoadingEvent] = useState(true);
  const [successModal, setSuccessModal] = useState<{
    code: string;
    quantity: number;
    total: number;
  } | null>(null);

  useEffect(() => {
    if (!eventId) {
      setEvent(null);
      setLoadingEvent(false);
      return;
    }

    setLoadingEvent(true);
    getEventById(eventId)
      .then((found) => {
        setEvent(found ?? null);
      })
      .finally(() => setLoadingEvent(false));
  }, [eventId]);

  if (loadingEvent) {
    return (
      <SafeAreaView style={styles.container}>
        <StackBackHeader title="Comprar entrada" />
        <LoadingState message="Cargando evento..." fullScreen />
      </SafeAreaView>
    );
  }

  if (!event) {
    return (
      <SafeAreaView style={styles.container}>
        <StackBackHeader title="Comprar entrada" />
        <FormFieldError message="No se encontró el evento seleccionado." />
      </SafeAreaView>
    );
  }

  const price = event.price ?? 0;
  const total = quantity * price;
  const maxQty = Math.min(10, Math.max(0, event.available));
  const soldOut = event.available <= 0;

  const clearError = (key: keyof PurchaseFormErrors) => {
    setErrors((current) => {
      if (!current[key]) {
        return current;
      }
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const changeQuantity = (delta: number) => {
    if (soldOut) {
      return;
    }
    setQuantity((current) => {
      const next = Math.min(maxQty || 1, Math.max(1, current + delta));
      return next;
    });
    clearError("quantity");
    clearError("availability");
    clearError("form");
  };

  const onConfirm = async () => {
    const nextErrors = validatePurchaseForm({
      quantity,
      available: event.available,
      isAuthenticated: !!user,
    });
    setErrors(nextErrors);

    if (hasFieldErrors(nextErrors)) {
      if (nextErrors.session) {
        showToast("Inicia sesión para comprar entradas.", "info");
        router.replace("/login");
      } else {
        showToast(
          getFirstErrorMessage(nextErrors) ??
            "Corrige la cantidad antes de continuar.",
          "error",
        );
      }
      return;
    }

    /*
      Emitir una entrada no se puede deshacer: no hay cancelacion ni
      devolucion en la aplicacion. Por eso la confirmacion viene encendida de
      fabrica, y quien la apaga lo hace a sabiendas desde Preferencias.
    */
    if (confirmarCompra) {
      const sigue = await new Promise<boolean>((resolver) => {
        Alert.alert(
          "Confirmar compra",
          `${quantity} ${quantity === 1 ? "entrada" : "entradas"} para «${
            event.title
          }». Total: ${total > 0 ? `$${total}` : "Gratis"}.`,
          [
            {
              text: "Cancelar",
              style: "cancel",
              onPress: () => resolver(false),
            },
            { text: "Comprar", onPress: () => resolver(true) },
          ],
          { onDismiss: () => resolver(false) },
        );
      });

      if (!sigue) {
        return;
      }
    }

    setSubmitting(true);

    const result = await createTicket({
      userId: user!.id,
      eventId: event.id,
      eventTitle: event.title,
      holder: user!.name,
      quantity,
      price,
      total,
      available: event.available,
    });

    if (!result.success) {
      setErrors({ form: result.error });
      setSubmitting(false);
      showToast(result.error, "error");
      return;
    }

    setSuccessModal({
      code: result.ticket.codigo_unico,
      quantity,
      total,
    });
    setSubmitting(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StackBackHeader title="Comprar entrada" />
      <View style={styles.card}>
        <Text style={styles.title}>{event.title}</Text>
        <Text style={styles.meta}>
          {event.date} • {event.time}
        </Text>

        {soldOut ? (
          <FormFieldError message="Este evento ya no tiene entradas disponibles." />
        ) : null}
        {errors.form ? <FormFieldError message={errors.form} /> : null}
        {errors.session ? <FormFieldError message={errors.session} /> : null}
        {errors.availability ? (
          <FormFieldError message={errors.availability} />
        ) : null}

        <View style={styles.infoRow}>
          <View style={styles.infoBlock}>
            <Text style={styles.infoLabel}>Ubicación</Text>
            <Text style={styles.infoValue}>{event.city}</Text>
          </View>
          <View style={styles.infoBlock}>
            <Text style={styles.infoLabel}>Precio unitario</Text>
            <Text style={styles.infoValue}>
              {event.price === 0 ? "Gratis" : `$${event.price}`}
            </Text>
          </View>
        </View>

        <View style={styles.infoBlock}>
          <Text style={styles.infoLabel}>Disponibles</Text>
          <Text style={styles.infoValue}>
            {soldOut ? "Agotado" : `${event.available} entradas`}
          </Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Cantidad</Text>
          <View style={styles.qtyRow}>
            <Pressable
              style={[styles.qtyButton, soldOut && styles.qtyButtonDisabled]}
              onPress={() => changeQuantity(-1)}
              disabled={soldOut || quantity <= 1}
            >
              <Text style={styles.qtyButtonText}>−</Text>
            </Pressable>
            <Text style={styles.qtyValue}>{quantity}</Text>
            <Pressable
              style={[styles.qtyButton, soldOut && styles.qtyButtonDisabled]}
              onPress={() => changeQuantity(1)}
              disabled={soldOut || quantity >= maxQty}
            >
              <Text style={styles.qtyButtonText}>+</Text>
            </Pressable>
          </View>
          <FormFieldError message={errors.quantity} />
          {!soldOut ? (
            <Text style={styles.qtyHint}>
              Máximo {maxQty} entradas por pedido
            </Text>
          ) : null}
        </View>

        <View style={styles.breakdown}>
          <View style={styles.rowBetween}>
            <Text style={styles.breakdownLabel}>Precio × cantidad</Text>
            <Text style={styles.breakdownValue}>
              {price === 0 ? "Gratis" : `$${price} × ${quantity}`}
            </Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>
              {price === 0 ? "Gratis" : `$${total}`}
            </Text>
          </View>
        </View>

        <Pressable
          style={[
            styles.confirmButton,
            (soldOut || submitting) && styles.confirmButtonDisabled,
          ]}
          onPress={onConfirm}
          disabled={soldOut || submitting}
        >
          <Text style={styles.confirmText}>
            {submitting
              ? "Procesando..."
              : soldOut
                ? "Agotado"
                : "Comprar ahora"}
          </Text>
        </Pressable>
      </View>

      <PurchaseSuccessModal
        visible={Boolean(successModal)}
        eventTitle={event.title}
        quantity={successModal?.quantity ?? quantity}
        total={successModal?.total ?? total}
        code={successModal?.code ?? ""}
        onViewTicket={() => {
          setSuccessModal(null);
          router.push("/(tabs)/tickets");
        }}
        onClose={() => {
          setSuccessModal(null);
          router.replace("/(tabs)");
        }}
      />
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: "transparent", padding: 20 },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      padding: 20,
      shadowColor: colors.cardShadow,
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.08,
      shadowRadius: 20,
      elevation: 6,
    },
    title: {
      color: colors.heading,
      fontSize: 18,
      fontWeight: "800",
      fontFamily: Fuente.extra,
    },
    meta: { color: colors.secondaryText, marginTop: 6, marginBottom: 14 },
    infoRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 10,
    },
    infoBlock: {
      backgroundColor: colors.background,
      borderRadius: 16,
      flex: 1,
      marginRight: 10,
      padding: 12,
      marginBottom: 10,
    },
    infoLabel: { color: colors.secondaryText, fontSize: 12, marginBottom: 4 },
    infoValue: {
      color: colors.heading,
      fontSize: 14,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
    },
    row: { marginTop: 12 },
    label: {
      color: colors.heading,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
      marginBottom: 8,
    },
    qtyRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 16,
    },
    qtyButton: {
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 12,
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    qtyButtonDisabled: {
      opacity: 0.45,
    },
    qtyButtonText: {
      color: colors.heading,
      fontSize: 22,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
    },
    qtyValue: {
      color: colors.heading,
      fontSize: 20,
      fontWeight: "800",
      fontFamily: Fuente.extra,
      minWidth: 32,
      textAlign: "center",
    },
    qtyHint: {
      color: colors.secondaryText,
      fontSize: 12,
      marginTop: 6,
    },
    breakdown: {
      marginTop: 18,
      backgroundColor: colors.background,
      borderRadius: 14,
      padding: 14,
    },
    rowBetween: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 8,
    },
    breakdownLabel: { color: colors.secondaryText, fontSize: 13 },
    breakdownValue: {
      color: colors.heading,
      fontWeight: "600",
      fontFamily: Fuente.semi,
    },
    totalLabel: { color: colors.secondaryText, fontSize: 14 },
    totalValue: {
      color: colors.accentText,
      fontWeight: "900",
      fontFamily: Fuente.extra,
      fontSize: 20,
    },
    confirmButton: {
      marginTop: 20,
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingVertical: 14,
      alignItems: "center",
    },
    confirmButtonDisabled: {
      opacity: 0.55,
    },
    confirmText: { color: "#fff", fontWeight: "800", fontFamily: Fuente.extra },
  });
