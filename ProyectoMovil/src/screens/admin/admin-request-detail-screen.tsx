import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { StackBackHeader } from "@/components/stack-back-header";
import { Space, Type, Fuente } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";
import { useToast } from "@/src/context/toast-context";
import { getValidationMessage } from "@/src/services/api-client";
import {
  approveOrganizer,
  getOrganizerRequest,
  rejectOrganizer,
  type OrganizerRequest,
} from "@/src/services/admin-service";

const MOTIVO_MINIMO = 10;

/**
 * Detalle de una solicitud de organizador.
 *
 * Las fotografias del local son la medida antifraude: sin verlas no tiene
 * sentido aprobar, asi que ocupan la mitad de la pantalla.
 */
export function AdminRequestDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const colors = useAppColors();
  const styles = getStyles(colors);
  const { showToast } = useToast();

  const [request, setRequest] = useState<OrganizerRequest | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [motivo, setMotivo] = useState("");

  const load = useCallback(async () => {
    if (!params.id) {
      setLoading(false);
      return;
    }

    try {
      const { request: solicitud, photos: fotos } = await getOrganizerRequest(
        params.id,
      );
      setRequest(solicitud);
      setPhotos(fotos);
    } catch {
      setRequest(null);
    }

    setLoading(false);
  }, [params.id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleApprove = () => {
    if (!request) {
      return;
    }

    Alert.alert(
      "Aprobar organizador",
      `${request.venueName ?? request.name} podrá publicar eventos y cobrar por ellos.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Aprobar",
          onPress: async () => {
            setSubmitting(true);

            try {
              await approveOrganizer(request.id);
            } catch (error) {
              setSubmitting(false);
              showToast(
                getValidationMessage(error, "No se pudo aprobar la solicitud."),
                "error",
              );
              return;
            }

            setSubmitting(false);
            showToast("Organizador aprobado.", "success");
            router.back();
          },
        },
      ],
    );
  };

  const handleReject = async () => {
    if (!request) {
      return;
    }

    if (motivo.trim().length < MOTIVO_MINIMO) {
      showToast(
        `Explica el motivo con al menos ${MOTIVO_MINIMO} caracteres.`,
        "error",
      );
      return;
    }

    setSubmitting(true);

    try {
      await rejectOrganizer(request.id, motivo.trim());
    } catch (error) {
      setSubmitting(false);
      showToast(
        getValidationMessage(error, "No se pudo rechazar la solicitud."),
        "error",
      );
      return;
    }

    setSubmitting(false);
    showToast("Solicitud rechazada.", "success");
    router.back();
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <StackBackHeader title="Solicitud" />
        <ActivityIndicator color={colors.primaryStrong} style={styles.loader} />
      </SafeAreaView>
    );
  }

  if (!request) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <StackBackHeader title="Solicitud" />
        <Text style={styles.notFound}>No se encontró la solicitud.</Text>
      </SafeAreaView>
    );
  }

  const pendiente = request.status === "pendiente";

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <StackBackHeader title="Solicitud" />

        <Text style={styles.kicker}>{request.status.toUpperCase()}</Text>
        <Text style={styles.venue}>
          {request.venueName ?? "Sin nombre de local"}
        </Text>
        <Text style={styles.eventTypes}>
          {request.eventTypes ?? "Sin tipo declarado"}
        </Text>

        <View style={styles.block}>
          <Text style={styles.blockTitle}>Responsable</Text>
          <Dato etiqueta="Nombre" valor={request.name} styles={styles} />
          <Dato etiqueta="Correo" valor={request.email} styles={styles} />
          <Dato etiqueta="Celular" valor={request.phone ?? "—"} styles={styles} />
          <Dato
            etiqueta="Cédula"
            valor={request.maskedId ?? "—"}
            styles={styles}
          />
        </View>

        <View style={styles.block}>
          <Text style={styles.blockTitle}>
            Fotografías del local ({photos.length})
          </Text>
          <Text style={styles.blockHint}>
            Comprueba que el sitio existe y corresponde al tipo de eventos
            declarado.
          </Text>

          {photos.length === 0 ? (
            <Text style={styles.noPhotos}>No adjuntó fotografías.</Text>
          ) : (
            photos.map((uri) => (
              <Image key={uri} source={{ uri }} style={styles.photo} />
            ))
          )}
        </View>

        {request.rejectionReason ? (
          <View style={styles.block}>
            <Text style={styles.blockTitle}>Motivo del rechazo</Text>
            <Text style={styles.reason}>{request.rejectionReason}</Text>
          </View>
        ) : null}

        {pendiente ? (
          <View style={styles.actions}>
            {rejecting ? (
              <>
                <Text style={styles.blockTitle}>Motivo del rechazo</Text>
                <Text style={styles.blockHint}>
                  Se le mostrará al solicitante, así que explica qué falta.
                </Text>
                <TextInput
                  multiline
                  numberOfLines={4}
                  onChangeText={setMotivo}
                  placeholder="Las fotografías no permiten identificar el local..."
                  placeholderTextColor={colors.secondaryText}
                  style={styles.motivoInput}
                  value={motivo}
                />
                <Pressable
                  disabled={submitting}
                  onPress={handleReject}
                  style={[styles.dangerButton, submitting && styles.disabled]}
                >
                  <Text style={styles.dangerButtonText}>
                    Confirmar rechazo
                  </Text>
                </Pressable>
                <Pressable onPress={() => setRejecting(false)}>
                  <Text style={styles.link}>Cancelar</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Pressable
                  disabled={submitting}
                  onPress={handleApprove}
                  style={[styles.primaryButton, submitting && styles.disabled]}
                >
                  {submitting ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.primaryButtonText}>
                      Aprobar organizador
                    </Text>
                  )}
                </Pressable>
                <Pressable onPress={() => setRejecting(true)}>
                  <Text style={styles.link}>Rechazar solicitud</Text>
                </Pressable>
              </>
            )}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Dato({
  etiqueta,
  valor,
  styles,
}: {
  etiqueta: string;
  valor: string;
  styles: ReturnType<typeof getStyles>;
}) {
  return (
    <View style={styles.datoRow}>
      <Text style={styles.datoLabel}>{etiqueta}</Text>
      <Text style={styles.datoValue} numberOfLines={1}>
        {valor}
      </Text>
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: "transparent", },
    content: { paddingHorizontal: Space.lg, paddingBottom: 100 },
    loader: { marginTop: Space.xl },
    notFound: {
      ...Type.body,
      color: colors.secondaryText,
      textAlign: "center",
      marginTop: Space.xl,
    },
    kicker: {
      fontSize: 10,
      fontWeight: "800", fontFamily: Fuente.extra,
      letterSpacing: 2,
      color: colors.accentText,
      marginTop: Space.sm,
    },
    venue: { ...Type.heading, color: colors.heading, marginTop: Space.xs },
    eventTypes: {
      ...Type.body,
      color: colors.secondaryText,
      marginBottom: Space.lg,
    },
    block: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: Space.md,
      marginBottom: Space.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
    },
    blockTitle: {
      ...Type.bodyStrong,
      color: colors.heading,
      marginBottom: Space.xs,
    },
    blockHint: {
      ...Type.caption,
      color: colors.secondaryText,
      marginBottom: Space.sm,
      fontWeight: "400", fontFamily: Fuente.normal,
    },
    datoRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: Space.md,
      paddingVertical: 5,
    },
    datoLabel: { ...Type.caption, color: colors.secondaryText },
    datoValue: { ...Type.caption, color: colors.text, flexShrink: 1 },
    photo: {
      width: "100%",
      height: 200,
      borderRadius: 12,
      marginBottom: Space.sm,
      backgroundColor: colors.primarySoft,
    },
    noPhotos: { ...Type.caption, color: colors.danger },
    reason: { ...Type.body, color: colors.text },
    actions: { marginTop: Space.sm },
    primaryButton: {
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingVertical: 15,
      alignItems: "center",
    },
    primaryButtonText: { color: "#fff", ...Type.bodyStrong, fontWeight: "800", fontFamily: Fuente.extra },
    dangerButton: {
      backgroundColor: colors.danger,
      borderRadius: 999,
      paddingVertical: 15,
      alignItems: "center",
      marginTop: Space.sm,
    },
    dangerButtonText: { color: "#fff", ...Type.bodyStrong, fontWeight: "800", fontFamily: Fuente.extra },
    disabled: { opacity: 0.6 },
    link: {
      ...Type.caption,
      color: colors.primaryStrong,
      textAlign: "center",
      marginTop: Space.md,
      fontWeight: "700", fontFamily: Fuente.negrita,
    },
    motivoInput: {
      backgroundColor: colors.inputBackground,
      borderColor: colors.borderStrong,
      borderWidth: 1,
      borderRadius: 12,
      color: colors.text,
      padding: Space.md - 4,
      minHeight: 96,
      textAlignVertical: "top",
    },
  });
