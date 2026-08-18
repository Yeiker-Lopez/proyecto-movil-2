import "react-native-reanimated";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { BrandSplash } from "@/components/brand-splash";
import { AppThemeProvider } from "@/src/context/theme-context";
import { AuthProvider } from "@/src/context/auth-context";
import { ToastProvider } from "@/src/context/toast-context";

// Keep default routing behavior; remove forced anchor to login so anonymous users see home
export const unstable_settings = {};

export default function RootLayout() {
  const [splashVisible, setSplashVisible] = useState(true);

  return (
    <GestureHandlerRootView style={styles.root}>
      <AuthProvider>
        <AppThemeProvider>
          <ToastProvider>
            {/*
              El Stack se monta SIEMPRE: Expo Router necesita un navegador en el
              layout raiz. El splash va encima como capa, no en su lugar; si se
              renderiza en vez del Stack, no hay nada que enrutar y la app
              aparece en blanco.
            */}
            <Stack>
              {/* Put the public tabs first so the app opens on home by default */}
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="login" options={{ headerShown: false }} />
              <Stack.Screen name="register" options={{ headerShown: false }} />
              <Stack.Screen name="organizer" options={{ headerShown: false }} />
              <Stack.Screen name="admin" options={{ headerShown: false }} />
              <Stack.Screen name="profile-edit" options={{ headerShown: false }} />
              <Stack.Screen
                name="purchase-history"
                options={{ headerShown: false }}
              />
              <Stack.Screen name="settings" options={{ headerShown: false }} />
              <Stack.Screen name="notifications" options={{ headerShown: false }} />
              <Stack.Screen name="favorites" options={{ headerShown: false }} />
              <Stack.Screen name="create-event" options={{ headerShown: false }} />
              <Stack.Screen name="event-detail" options={{ headerShown: false }} />
              <Stack.Screen name="buy-ticket" options={{ headerShown: false }} />
              <Stack.Screen name="reviews" options={{ headerShown: false }} />
            </Stack>

            {splashVisible ? (
              <View style={StyleSheet.absoluteFill} pointerEvents="none">
                <BrandSplash onFinish={() => setSplashVisible(false)} />
              </View>
            ) : null}

            <StatusBar style="auto" />
          </ToastProvider>
        </AppThemeProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
