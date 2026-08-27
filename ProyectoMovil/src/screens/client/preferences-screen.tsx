import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  SettingsGroup,
  SettingsPending,
  SettingsSegments,
  SettingsSwitch,
} from "@/components/settings-group";
import { StackBackHeader } from "@/components/stack-back-header";
import { Space, Type } from "@/constants/theme";
import {
  usePreferences,
  type PantallaInicio,
} from "@/src/context/preferences-context";
import {
  useAppColors,
  useAppTheme,
  type AppThemeMode,
} from "@/src/context/theme-context";

const MODOS: { valor: AppThemeMode; etiqueta: string }[] = [
  { valor: "light", etiqueta: "Claro" },
  { valor: "dark", etiqueta: "Oscuro" },
  { valor: "system", etiqueta: "Sistema" },
];

const PANTALLAS: { valor: PantallaInicio; etiqueta: string }[] = [
  { valor: "inicio", etiqueta: "Inicio" },
  { valor: "explorar", etiqueta: "Explorar" },
  { valor: "asistente", etiqueta: "Asistente" },
];

const NOMBRE_MODO: Record<AppThemeMode, string> = {
  light: "Claro",
  dark: "Oscuro",
  system: "Sistema",
};

const NOMBRE_PANTALLA: Record<PantallaInicio, string> = {
  inicio: "Inicio",
  explorar: "Explorar",
  asistente: "Asistente",
};

/**
 * Preferencias: como se comporta la aplicacion.
 *
 * Los datos de la cuenta viven aparte, en «Tu cuenta». La division no es
 * cosmetica: quien busca cambiar su celular no deberia tener que pasar por
 * delante de interruptores de animaciones.
 *
 * Cada grupo va plegado y su cabecera lleva el estado escrito, asi que casi
 * nunca hace falta abrirlo para saber como esta.
 */
export function PreferencesScreen() {
  const colors = useAppColors();
  const styles = getStyles(colors);
  const { mode, setMode } = useAppTheme();
  const {
    burbujaActiva,
    reducirAnimaciones,
    confirmarCompra,
    pantallaInicio,
    actualizar,
  } = usePreferences();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <StackBackHeader title="Preferencias" />
        <Text style={styles.bajada}>Cómo se comporta la app contigo.</Text>

        <View style={styles.grupos}>
          <SettingsGroup
            titulo="Apariencia"
            resumen={`${NOMBRE_MODO[mode]} · ${
              reducirAnimaciones
                ? "animaciones reducidas"
                : "animaciones activas"
            }`}
            abierto
          >
            <SettingsSegments
              opciones={MODOS}
              valor={mode}
              onChange={setMode}
            />
            <SettingsSwitch
              titulo="Reducir animaciones"
              descripcion="Deja quieto el orbe del asistente y quita las entradas de las tarjetas."
              valor={reducirAnimaciones}
              onChange={(valor) => actualizar({ reducirAnimaciones: valor })}
            />
          </SettingsGroup>

          <SettingsGroup
            titulo="Navegación"
            resumen={`Abre en ${NOMBRE_PANTALLA[pantallaInicio]} · burbuja ${
              burbujaActiva ? "activa" : "apagada"
            }`}
          >
            <SettingsSwitch
              titulo="Burbuja flotante"
              descripcion="El botón con la marca que se arrastra y abre los accesos rápidos."
              valor={burbujaActiva}
              onChange={(valor) => actualizar({ burbujaActiva: valor })}
            />
            <View style={styles.etiquetaSegmentos}>
              <Text style={styles.etiquetaTexto}>Abrir la app en</Text>
            </View>
            <SettingsSegments
              opciones={PANTALLAS}
              valor={pantallaInicio}
              onChange={(valor) => actualizar({ pantallaInicio: valor })}
            />
          </SettingsGroup>

          <SettingsGroup
            titulo="Compras"
            resumen={
              confirmarCompra ? "Confirmación activa" : "Sin confirmación"
            }
          >
            <SettingsSwitch
              titulo="Confirmar antes de comprar"
              descripcion="Te preguntamos antes de emitir la entrada. Emitirla no se puede deshacer."
              valor={confirmarCompra}
              onChange={(valor) => actualizar({ confirmarCompra: valor })}
            />
          </SettingsGroup>

          {/*
            Estos tres no se pueden encender todavia: hace falta
            `expo-notifications`, permisos, guardar el token en la API y un
            disparador por cada aviso. Se dejan a la vista y apagados para que
            se sepa que estan en camino, pero sin interruptor que se mueva sin
            hacer nada.
          */}
          <SettingsGroup titulo="Avisos" resumen="3 sin configurar">
            <SettingsPending
              titulo="Eventos nuevos en Manta"
              descripcion="Cuando se publique algo que encaje contigo."
            />
            <SettingsPending
              titulo="Recordatorio antes del evento"
              descripcion="Unas horas antes de un evento con entrada tuya."
            />
            <SettingsPending
              titulo="Cambios en tus eventos"
              descripcion="Si cambia la hora o el lugar de algo que compraste."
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
    etiquetaSegmentos: {
      paddingHorizontal: Space.md,
      paddingTop: Space.md - 2,
      paddingBottom: Space.sm,
    },
    etiquetaTexto: {
      ...Type.body,
      color: colors.text,
    },
  });
