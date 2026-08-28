import { useRequireRole } from "@/src/hooks/useRequireRole";
import { Stack } from "expo-router";
import React from "react";

export default function OrganizerLayout() {
  // Antes bastaba con tener sesion, asi que cualquier cliente podia navegar a
  // /organizer/dashboard. La API ya devuelve 403, pero la pantalla no deberia
  // llegar a mostrarse. La propiedad de cada evento la sigue comprobando el
  // servidor: el rol dice quien entra, no que puede tocar.
  useRequireRole("organizador", "admin");

  return (
    <Stack
      initialRouteName="(tabs)"
      screenOptions={{ headerShown: false, animation: "slide_from_right" }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="edit-event" options={{ headerShown: false }} />
      <Stack.Screen name="attendees" options={{ headerShown: false }} />
      <Stack.Screen name="stats" options={{ headerShown: false }} />
      <Stack.Screen name="scan-qr" options={{ headerShown: false }} />
      <Stack.Screen
        name="create-publication"
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="venue-photos"
        options={{ headerShown: false }}
      />
    </Stack>
  );
}
