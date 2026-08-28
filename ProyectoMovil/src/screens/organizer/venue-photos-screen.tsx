import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { StackBackHeader } from "@/components/stack-back-header";
import { Fuente, Space, Type } from "@/constants/theme";
import { useAuth } from "@/src/context/auth-context";
import { useAppColors } from "@/src/context/theme-context";
import { useToast } from "@/src/context/toast-context";
import { getValidationMessage } from "@/src/services/api-client";
import {
  elegirFoto,
  quitarFotoDeLocal,
  subirFotoDeLocal,
} from "@/src/services/profile-media-service";

/** Lo mismo que acepta la API. */
const MAX = 8;

/**
 * Las fotos del local, editables.
 *
 * Se piden al registrarse como organizador —al menos una, es obligatorio— y
 * hasta ahora quedaban congeladas para siempre: no habia ninguna pantalla que
 * las mostrara ni forma de cambiarlas. Si el organizador se mudaba de sede, su
 * pagina publica seguia ensenando el local viejo y no podia hacer nada.
 *
 * No se puede bajar de una. El registro las exige, y un organizador aprobado
 * sin ninguna tendria una pagina vacia y una solicitud que ya no cumple lo que
 * se le pidio; la API lo vuelve a comprobar por su cuenta.
 */
export function VenuePhotosScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const { width } = useWindowDimensions();
  const { user, applyUser } = useAuth();
  const { showToast } = useToast();

  const [ocupado, setOcupado] = useState(false);

  const fotos = user?.venuePhotos ?? [];

  // Dos columnas con el mismo margen que el resto de la aplicacion.
  const lado = Math.floor((width - Space.lg * 2 - Space.sm) / 2);

  const anadir = async () => {
    if (ocupado || fotos.length >= MAX) {
      return;
    }

    try {
      // Sin recorte cuadrado: un local se ensena apaisado, y forzar el cuadrado
      // recortaria justo lo que da idea del sitio.
      const uri = await elegirFoto(false);

      if (!uri) {
        return;
      }

      setOcupado(true);
      await applyUser(await subirFotoDeLocal(uri));
      showToast("Foto añadida.", "success");
    } catch (fallo) {
      showToast(
        getValidationMessage(fallo, "No pudimos subir la foto."),
        "error",
      );
    }

    setOcupado(false);
  };

  const quitar = (url: string) => {
    Alert.alert(
      "Quitar esta foto",
      "Dejará de verse en tu página pública.",
      [
        {
          text: "Quitar",
          style: "destructive",
          onPress: async () => {
            setOcupado(true);

            try {
              await applyUser(await quitarFotoDeLocal(url));
            } catch (fallo) {
              showToast(
                getValidationMessage(fallo, "No pudimos quitarla."),
                "error",
              );
            }

            setOcupado(false);
          },
        },
        { text: "Cancelar", style: "cancel" },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        <StackBackHeader title="Fotos de mi local" />

        <Text style={styles.ayuda}>
          Son las que ve la gente en tu página. Salen en «El local», dentro de
          tus destacados. Puedes tener hasta {MAX}.
        </Text>

        <View style={styles.malla}>
          {fotos.map((url) => (
            <View key={url} style={{ width: lado, height: lado }}>
              <Image source={{ uri: url }} style={styles.foto} />

              <Pressable
                onPress={() => quitar(url)}
                disabled={ocupado}
                hitSlop={8}
                style={styles.quitar}
                accessibilityRole="button"
                accessibilityLabel="Quitar esta foto del local"
              >
                <Ionicons name="close" size={15} color="#FFFFFF" />
              </Pressable>
            </View>
          ))}

          {fotos.length < MAX ? (
            <Pressable
              onPress={anadir}
              disabled={ocupado}
              style={[styles.anadir, { width: lado, height: lado }]}
              accessibilityRole="button"
              accessibilityLabel="Añadir una foto del local"
            >
              {ocupado ? (
                <ActivityIndicator size="small" color={colors.primaryStrong} />
              ) : (
                <>
                  <Ionicons name="add" size={26} color={colors.primaryStrong} />
                  <Text style={styles.anadirTexto}>Añadir foto</Text>
                </>
              )}
            </Pressable>
          ) : null}
        </View>

        {/* La regla se dice antes de que la descubran a golpe de error. */}
        {fotos.length === 1 ? (
          <Text style={styles.nota}>
            Esta es tu única foto, así que no se puede quitar. Añade otra si
            quieres cambiarla.
          </Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: "transparent" },
    scroll: { paddingHorizontal: Space.lg, paddingBottom: Space.xxl },

    ayuda: {
      ...Type.body,
      color: colors.secondaryText,
      marginBottom: Space.lg,
    },

    malla: { flexDirection: "row", flexWrap: "wrap", gap: Space.sm },
    foto: {
      ...StyleSheet.absoluteFillObject,
      borderRadius: 16,
      backgroundColor: colors.surfaceAlt,
    },
    quitar: {
      position: "absolute",
      top: 7,
      right: 7,
      width: 26,
      height: 26,
      borderRadius: 13,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(6,12,20,0.62)",
    },
    anadir: {
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
      gap: 3,
      borderWidth: 1.5,
      borderStyle: "dashed",
      borderColor: colors.borderStrong,
      backgroundColor: colors.surfaceAlt,
    },
    anadirTexto: {
      ...Type.caption,
      fontSize: 12,
      fontFamily: Fuente.negrita,
      color: colors.primaryStrong,
    },

    nota: {
      ...Type.caption,
      color: colors.secondaryText,
      marginTop: Space.md,
    },
  });
