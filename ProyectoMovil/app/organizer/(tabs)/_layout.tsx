import { type Href, Tabs } from "expo-router";
import React from "react";

import { GlassTabBar } from "@/components/glass-tab-bar";
import { useAuth } from "@/src/context/auth-context";

/** A donde lleva cada pestana del area de organizador. */
const RUTAS: Record<string, Href> = {
  index: "/organizer/(tabs)",
  dashboard: "/organizer/(tabs)/dashboard",
  "create-event": "/organizer/(tabs)/create-event",
  settings: "/organizer/(tabs)/settings",
};

export default function OrganizerTabLayout() {
  const { user } = useAuth();

  // Lo decide la API, no el rol: un organizador pendiente de revision entra al
  // panel para ver su estado, pero todavia no puede publicar.
  const puedePublicar = user?.canPublish ?? false;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // Transparente para que el paisaje de fondo llegue tambien al
        // area del organizador.
        sceneStyle: { backgroundColor: "transparent" },
      }}
      tabBar={(props) => <GlassTabBar {...props} rutas={RUTAS} />}
    >
      <Tabs.Screen name="index" options={{ title: "Inicio" }} />
      <Tabs.Screen name="dashboard" options={{ title: "Panel" }} />

      {/*
        «Publicar» se oculta mientras la solicitud esta en revision. Dejarla a
        la vista llevaba a rellenar el formulario entero para toparse con un
        403 al enviarlo; el aviso de la portada explica el porque.
      */}
      <Tabs.Screen
        name="create-event"
        options={{
          title: "Publicar",
          tabBarItemStyle: { display: puedePublicar ? "flex" : "none" },
        }}
      />

      <Tabs.Screen name="settings" options={{ title: "Ajustes" }} />
    </Tabs>
  );
}
