import { Stack } from "expo-router";
import React from "react";

import { useRequireRole } from "@/src/hooks/useRequireRole";

export default function AdminLayout() {
  // Zona exclusiva del administrador. La API tambien lo exige con role:admin;
  // esto evita que la pantalla llegue a mostrarse.
  useRequireRole("admin");

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="request" />
    </Stack>
  );
}
