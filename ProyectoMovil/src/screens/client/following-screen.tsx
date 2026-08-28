import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/empty-state";
import { LoadingState } from "@/components/loading-state";
import { StackBackHeader } from "@/components/stack-back-header";
import { Fuente, Space, Type } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";
import {
  getFollowedOrganizers,
  type OrganizerProfile,
} from "@/src/services/organizers-service";

/** Los organizadores que sigue quien tiene la sesion abierta. */
export function FollowingScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const router = useRouter();

  const [organizadores, setOrganizadores] = useState<OrganizerProfile[]>([]);
  const [cargando, setCargando] = useState(true);

  // Se recarga al volver: si acabas de dejar de seguir a alguien en su perfil,
  // la lista no puede seguir mostrandolo.
  useFocusEffect(
    useCallback(() => {
      let vivo = true;

      getFollowedOrganizers()
        .then((lista) => {
          if (vivo) {
            setOrganizadores(lista);
          }
        })
        .catch(() => {
          if (vivo) {
            setOrganizadores([]);
          }
        })
        .finally(() => {
          if (vivo) {
            setCargando(false);
          }
        });

      return () => {
        vivo = false;
      };
    }, []),
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <StackBackHeader title="Organizadores" />
        <Text style={styles.bajada}>Los que sigues en Manta.</Text>

        {cargando ? (
          <LoadingState message="Cargando..." />
        ) : organizadores.length === 0 ? (
          <EmptyState
            icon="people-outline"
            title="Todavía no sigues a nadie"
            description="Entra en un evento y toca el nombre de quien lo organiza para ver su página."
            actionLabel="Explorar eventos"
            onAction={() => router.replace("/(tabs)/search")}
          />
        ) : (
          <View style={styles.lista}>
            {organizadores.map((organizador) => (
              <Pressable
                key={organizador.id}
                style={styles.fila}
                onPress={() =>
                  router.push({
                    pathname: "/organizer-profile",
                    params: { id: organizador.id },
                  })
                }
                accessibilityRole="button"
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarTexto}>
                    {organizador.nombre.slice(0, 2).toUpperCase()}
                  </Text>
                </View>

                <View style={styles.texto}>
                  <Text style={styles.nombre} numberOfLines={1}>
                    {organizador.nombreLocal ?? organizador.nombre}
                  </Text>
                  <Text style={styles.meta} numberOfLines={1}>
                    {organizador.eventosPublicados}{" "}
                    {organizador.eventosPublicados === 1 ? "evento" : "eventos"}
                    {" · "}
                    {organizador.seguidores}{" "}
                    {organizador.seguidores === 1 ? "seguidor" : "seguidores"}
                  </Text>
                </View>

                <Text style={styles.flecha}>{"\u203A"}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: "transparent" },
    content: { padding: Space.lg, paddingBottom: Space.xxl },
    bajada: {
      ...Type.body,
      color: colors.secondaryText,
      marginTop: Space.xs,
      marginBottom: Space.lg,
    },
    lista: { gap: Space.sm },
    fila: {
      flexDirection: "row",
      alignItems: "center",
      gap: Space.md - 2,
      backgroundColor: colors.surface,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      padding: Space.md - 2,
    },
    avatar: {
      width: 46,
      height: 46,
      borderRadius: 23,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.primary,
    },
    avatarTexto: {
      ...Type.bodyStrong,
      fontSize: 16,
      fontFamily: Fuente.extra,
      color: colors.heading,
    },
    texto: { flex: 1, minWidth: 0 },
    nombre: {
      ...Type.bodyStrong,
      fontSize: 15.5,
      fontFamily: Fuente.extra,
      color: colors.heading,
    },
    meta: {
      ...Type.caption,
      color: colors.secondaryText,
      marginTop: 2,
    },
    flecha: { ...Type.title, color: colors.borderStrong },
  });
