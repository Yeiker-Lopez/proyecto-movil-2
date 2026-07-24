import { useRequireAuth } from "@/src/hooks/useRequireRole";
import { Stack } from "expo-router";
import React from "react";

export default function OrganizerLayout() {
  // El servidor comprueba que el usuario sea dueño de cada evento.
  useRequireAuth();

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
    </Stack>
  );
}
