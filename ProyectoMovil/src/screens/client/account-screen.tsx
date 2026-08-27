import { router } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  SettingsGroup,
  SettingsLink,
  SettingsPending,
} from "@/components/settings-group";
import { StackBackHeader } from "@/components/stack-back-header";
import { Space, Type } from "@/constants/theme";
import { useAuth } from "@/src/context/auth-context";
import { useAppColors } from "@/src/context/theme-context";

/** «Añadir» cuando el dato falta: el hueco vacio no se explica solo. */
function valorODefecto(valor: string | null | undefined): string {
  return valor && valor.trim() ? valor : "Añadir";
}

/**
 * Tu cuenta: los datos que la aplicacion guarda de ti.
 *
 * Separada de «Preferencias» a proposito. Aqui va lo que **eres**; alli, como
 * quieres que se comporte la app.
 */
export function AccountScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const { user } = useAuth();

  const faltan = [user?.celular, user?.ciudad, user?.cedula].filter(
    (v) => !v,
  ).length;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <StackBackHeader title="Tu cuenta" />
        <Text style={styles.bajada}>Los datos que guardamos de ti.</Text>

        <View style={styles.grupos}>
          <SettingsGroup
            titulo="Datos"
            resumen={
              faltan === 0
                ? "Completos"
                : `${faltan} ${faltan === 1 ? "dato" : "datos"} sin rellenar`
            }
            abierto
          >
            <SettingsLink
              titulo="Nombre"
              valor={user?.name ?? "—"}
              onPress={() => router.push("/profile-edit")}
            />
            <SettingsLink
              titulo="Correo"
              valor={user?.email ?? "—"}
              onPress={() => router.push("/profile-edit")}
            />
            <SettingsLink
              titulo="Celular"
              descripcion="Te avisamos aquí si un evento cambia de hora."
              valor={valorODefecto(user?.celular)}
              onPress={() => router.push("/profile-edit")}
            />
            <SettingsLink
              titulo="Ciudad"
              valor={valorODefecto(user?.ciudad)}
              onPress={() => router.push("/profile-edit")}
            />
            {/* La API la devuelve enmascarada a proposito: identifica a la
                persona y no hace falta entera en el telefono. */}
            <SettingsLink
              titulo="Cédula"
              descripcion="La usamos para validar tu identidad."
              valor={valorODefecto(user?.cedula)}
              onPress={() => router.push("/profile-edit")}
            />
          </SettingsGroup>

          <SettingsGroup titulo="Seguridad" resumen="Contraseña">
            <SettingsPending
              titulo="Cambiar contraseña"
              descripcion="Necesita un endpoint nuevo en la API."
            />
          </SettingsGroup>

          {/*
            Las dos de abajo no son un capricho: en cuanto la aplicacion este
            publicada, poder llevarse los datos y poder borrar la cuenta son
            exigibles por proteccion de datos. Se dejan a la vista para que no
            se olviden.
          */}
          <SettingsGroup titulo="Privacidad" resumen="Datos y borrado">
            <SettingsPending
              titulo="Descargar mis datos"
              descripcion="Una copia de tu perfil, entradas y reseñas."
            />
            <SettingsPending
              titulo="Eliminar mi cuenta"
              descripcion="Falta decidir qué pasa con las entradas compradas y los eventos publicados."
            />
          </SettingsGroup>
        </View>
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
    },
    grupos: { marginTop: Space.lg },
  });
