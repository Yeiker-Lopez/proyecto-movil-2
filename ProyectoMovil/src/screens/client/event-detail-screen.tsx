import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AuthRequiredModal } from "@/components/auth-required-modal";
import { EventMapPreview } from "@/components/event-map-preview";
import { EventReviewsSection } from "@/components/event-reviews-section";
import { StackBackHeader } from "@/components/stack-back-header";
import { LoadingState } from "@/components/loading-state";
import { useAppColors } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { useToast } from "@/src/context/toast-context";
import { getEventById } from "@/src/services/events-service";
import { isFavorite, toggleFavorite } from "@/src/services/favorites-service";
import type { EventItem } from "@/src/types";
import { Fuente, Type } from "@/constants/theme";

const DESCRIPTION_LIMIT = 140;

// Sin `id` no hay evento que mostrar. Antes caia en "1", asi que la pantalla
// abria un evento arbitrario en lugar de avisar del fallo.
export function EventDetailScreen({ id }: { id?: string }) {
  const router = useRouter();
  const params = useLocalSearchParams();
  const colors = useAppColors();
  const styles = getStyles(colors);
  const { user } = useAuth();
  const { showToast } = useToast();
  const eventId = (params.id as string) ?? id;
  const [event, setEvent] = useState<EventItem | null>(null);
  const [favorite, setFavorite] = useState(false);
  const [expandedDescription, setExpandedDescription] = useState(false);
  /** Texto del aviso de sesion; `null` mantiene el modal cerrado. */
  const [authPrompt, setAuthPrompt] = useState<string | null>(null);

  const loadEvent = useCallback(async () => {
    if (!eventId) {
      setEvent(null);
      return;
    }

    const found = await getEventById(eventId);
    setEvent(found ?? null);
    if (user && found) {
      setFavorite(await isFavorite(found.id));
    }
  }, [eventId, user]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const handleToggleFavorite = async () => {
    if (!event) {
      return;
    }
    if (!user) {
      // Sin sesion no se redirige de golpe: se explica por que hace falta y se
      // deja volver a explorar.
      setAuthPrompt("Para guardar este evento en favoritos");
      return;
    }
    const eraFavorito = favorite;

    // Actualizacion optimista: el corazon cambia al instante y la red se
    // resuelve detras. Si falla, se revierte.
    setFavorite(!eraFavorito);

    try {
      await toggleFavorite(event.id, eraFavorito);
    } catch {
      setFavorite(eraFavorito);
      showToast("No se pudo actualizar tus favoritos.", "error");
      return;
    }

    showToast(
      eraFavorito ? "Eliminado de favoritos." : "Agregado a favoritos.",
      "success",
    );
  };

  const handleBuy = () => {
    if (!event) {
      return;
    }
    if (!user) {
      setAuthPrompt("Para adquirir tu entrada");
      return;
    }
    router.push({ pathname: "/buy-ticket", params: { id: event.id } });
  };

  const handleShare = async () => {
    if (!event) {
      return;
    }
    try {
      await Share.share({
        message: `${event.title}\n${event.date} • ${event.city}\n${event.address}`,
      });
    } catch (error) {
      console.warn("Error sharing event", error);
    }
  };

  if (!event) {
    return (
      <SafeAreaView style={styles.container}>
        <StackBackHeader title="Detalle del evento" />
        <LoadingState message="Cargando evento..." fullScreen />
      </SafeAreaView>
    );
  }

  const joined = event.capacity - event.available;
  const needsReadMore = event.description.length > DESCRIPTION_LIMIT;
  const descriptionText =
    expandedDescription || !needsReadMore
      ? event.description
      : `${event.description.slice(0, DESCRIPTION_LIMIT).trim()}...`;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <StackBackHeader
          derecha={
            event.createdBy ? (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/organizer-profile",
                    params: { id: event.createdBy },
                  })
                }
                hitSlop={10}
                style={styles.organizadorAvatar}
                accessibilityRole="button"
                accessibilityLabel={`Ver la página de ${event.organizer}`}
              >
                <Text style={styles.organizadorIniciales}>
                  {event.organizer.slice(0, 2).toUpperCase()}
                </Text>
              </Pressable>
            ) : null
          }
        />
        <Image source={{ uri: event.image }} style={styles.image} />
        <View style={styles.body}>
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{event.title}</Text>
              <Text style={styles.meta}>
                {event.city} • {event.address}
              </Text>
            </View>
            <Pressable onPress={handleToggleFavorite} hitSlop={8}>
              <Text style={styles.favorite}>{favorite ? "♥" : "♡"}</Text>
            </Pressable>
            <Pressable
              onPress={handleShare}
              hitSlop={8}
              style={styles.shareIcon}
            >
              <Text style={styles.shareIconText}>Compartir</Text>
            </Pressable>
            <View style={styles.priceBadge}>
              <Text style={styles.priceText}>
                {event.price === 0 ? "Gratis" : `$${event.price}`}
              </Text>
            </View>
          </View>

          <View style={styles.peopleRow}>
            <Text style={styles.peopleText}>{joined} personas inscritas</Text>
          </View>

          <Text style={styles.sectionTitle}>Descripción</Text>
          <Text style={styles.description}>{descriptionText}</Text>
          {needsReadMore ? (
            <Pressable
              onPress={() => setExpandedDescription((value) => !value)}
            >
              <Text style={styles.readMore}>
                {expandedDescription ? "Leer menos" : "Leer más"}
              </Text>
            </Pressable>
          ) : null}

          <EventMapPreview event={event} />

          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}> Fecha</Text>
            <Text style={styles.infoValue}>{event.date}</Text>
          </View>
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}> Horario</Text>
            <Text style={styles.infoValue}>{event.time}</Text>
          </View>
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}> Disponibles</Text>
            <Text style={styles.infoValue}>
              {event.available}/{event.capacity}
            </Text>
          </View>

          <EventReviewsSection eventId={event.id} />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          style={styles.buyButton}
          onPress={handleBuy}
          accessibilityRole="button"
        >
          <Text style={styles.buyButtonText}>
            Comprar entrada {event.price === 0 ? "Gratis" : `$${event.price}`}
          </Text>
        </Pressable>
      </View>

      <AuthRequiredModal
        visible={authPrompt !== null}
        onClose={() => setAuthPrompt(null)}
        action={authPrompt ?? undefined}
      />
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: "transparent" },
    content: { paddingBottom: 100 },
    image: { height: 260, width: "100%" },
    body: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      marginTop: -18,
      padding: 20,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    title: {
      color: colors.heading,
      fontSize: 24,
      fontWeight: "800",
      fontFamily: Fuente.extra,
      flex: 1,
    },
    meta: { color: colors.secondaryText, fontSize: 13, marginTop: 6 },
    favorite: { color: colors.accentText, fontSize: 22, marginHorizontal: 8 },
    shareIcon: { marginRight: 8 },
    shareIconText: {
      color: colors.primaryStrong,
      fontSize: 20,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
    },
    priceBadge: {
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    priceText: {
      color: "#fff",
      fontSize: 13,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
    },
    peopleRow: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: 16,
      marginBottom: 8,
    },
    peopleText: {
      color: colors.heading,
      fontSize: 14,
      fontWeight: "600",
      fontFamily: Fuente.semi,
    },
    sectionTitle: {
      color: colors.heading,
      fontSize: 16,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
      marginTop: 12,
    },
    description: {
      color: colors.secondaryText,
      fontSize: 14,
      lineHeight: 22,
      marginTop: 8,
    },
    readMore: {
      color: colors.primaryStrong,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
      marginTop: 6,
      fontSize: 13,
    },
    /**
     * Acceso a la pagina del organizador, en la esquina de la cabecera.
     *
     * Sin etiqueta: es la contrapartida de ponerlo ahi. A cambio no le quita
     * sitio a nada y esta siempre en el mismo lugar, se haya hecho scroll o
     * no. El nombre viaja en la etiqueta de accesibilidad.
     */
    organizadorAvatar: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.primary,
      borderWidth: 2,
      borderColor: colors.background,
    },
    organizadorIniciales: {
      ...Type.caption,
      fontSize: 13,
      fontFamily: Fuente.extra,
      color: colors.heading,
    },
    infoCard: {
      backgroundColor: colors.background,
      borderRadius: 14,
      marginTop: 12,
      padding: 14,
    },
    infoTitle: {
      color: colors.heading,
      fontSize: 14,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
    },
    infoValue: { color: colors.secondaryText, fontSize: 13, marginTop: 4 },
    footer: {
      position: "absolute",
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: colors.surface,
      padding: 14,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    buyButton: {
      backgroundColor: colors.heading,
      borderRadius: 999,
      paddingVertical: 14,
      alignItems: "center",
    },
    buyButtonText: {
      color: colors.onHeading,
      fontSize: 16,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
    },
  });
