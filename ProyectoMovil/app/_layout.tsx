import "react-native-reanimated";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import {
  useFonts,
  PlusJakartaSans_300Light,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from "@expo-google-fonts/plus-jakarta-sans";

import { AppBackground } from "@/components/app-background";
import { FloatingBubble } from "@/components/floating-bubble";
import { BrandSplash } from "@/components/brand-splash";
import { AppThemeProvider } from "@/src/context/theme-context";
import { AuthProvider } from "@/src/context/auth-context";
import { PreferencesProvider } from "@/src/context/preferences-context";
import { ToastProvider } from "@/src/context/toast-context";

// Keep default routing behavior; remove forced anchor to login so anonymous users see home
export const unstable_settings = {};

export default function RootLayout() {
  const [animacionTerminada, setAnimacionTerminada] = useState(false);

  // Plus Jakarta Sans trae un archivo por peso: pedir «800» sobre la familia
  // normal daria texto redondo, no grueso.
  const [fuentesListas] = useFonts({
    PlusJakartaSans_300Light,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  // El splash tapa la carga de las fuentes. Sin esto la interfaz aparece con la
  // tipografia del sistema y salta a la propia a media pantalla.
  const splashVisible = !animacionTerminada || !fuentesListas;

  return (
    <GestureHandlerRootView style={styles.root}>
      <AuthProvider>
        <AppThemeProvider>
          <PreferencesProvider>
            <ToastProvider>
              {/*
              El Stack se monta SIEMPRE: Expo Router necesita un navegador en el
              layout raiz. El splash va encima como capa, no en su lugar; si se
              renderiza en vez del Stack, no hay nada que enrutar y la app
              aparece en blanco.
            */}
              {/*
              Fondo comun, detras del navegador y montado una sola vez: por
              pantalla se recargaria en cada transicion y parpadearia.
            */}
              <AppBackground />

              <Stack
                screenOptions={{
                  contentStyle: { backgroundColor: "transparent" },
                }}
              >
                {/* Put the public tabs first so the app opens on home by default */}
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="login" options={{ headerShown: false }} />
                <Stack.Screen
                  name="register"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="organizer"
                  options={{ headerShown: false }}
                />
                <Stack.Screen name="admin" options={{ headerShown: false }} />
                <Stack.Screen
                  name="profile-edit"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="purchase-history"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="settings"
                  options={{ headerShown: false }}
                />

                <Stack.Screen name="account" options={{ headerShown: false }} />
                <Stack.Screen
                  name="following"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="organizer-profile"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="publication"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="notifications"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="favorites"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="create-event"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="event-detail"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="buy-ticket"
                  options={{ headerShown: false }}
                />
                <Stack.Screen name="reviews" options={{ headerShown: false }} />
              </Stack>

              {splashVisible ? (
                <View style={StyleSheet.absoluteFill} pointerEvents="none">
                  <BrandSplash onFinish={() => setAnimacionTerminada(true)} />
                </View>
              ) : null}

              {/*
              Burbuja de accesos rapidos. Va montada una sola vez y aqui: por
              pantalla reapareceria desde su posicion inicial en cada
              transicion. Ella decide donde dejarse ver.
            */}
              <FloatingBubble />

              <StatusBar style="auto" />
            </ToastProvider>
          </PreferencesProvider>
        </AppThemeProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
