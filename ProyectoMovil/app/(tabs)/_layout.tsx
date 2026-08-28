import { type Href, Tabs } from "expo-router";
import React from "react";

import { GlassTabBar } from "@/components/glass-tab-bar";
import { useAuth } from "@/src/context/auth-context";

/**
 * A donde lleva cada pestana.
 *
 * Son las mismas direcciones que usa cualquier `router.push` de la aplicacion,
 * y se declaran aqui —al lado de los `Tabs.Screen`— para que anadir una
 * pestana sin decir a donde va sea imposible de pasar por alto.
 */
const RUTAS: Record<string, Href> = {
  index: "/(tabs)",
  search: "/(tabs)/search",
  assistant: "/(tabs)/assistant",
  tickets: "/(tabs)/tickets",
  profile: "/(tabs)/profile",
};

export default function TabLayout() {
  const { isAuthenticated } = useAuth();

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      // Barra propia: cristal esmerilado y sin iconos. La interfaz es
      // puramente tipografica, asi que no se importa ninguna libreria de
      // iconos y la pestana activa se distingue por peso y color.
      tabBar={(props) => <GlassTabBar {...props} rutas={RUTAS} />}
    >
      <Tabs.Screen name="index" options={{ title: "Inicio" }} />
      <Tabs.Screen name="search" options={{ title: "Explorar" }} />

      {/*
        El asistente va en el centro por dos motivos: es la accion mas
        destacada y cae bajo el pulgar. El orden de estas declaraciones es el
        orden de la barra.
      */}
      <Tabs.Screen name="assistant" options={{ title: "Asistente" }} />

      {/*
        Entradas y Perfil solo existen con sesion. El invitado explora, busca y
        abre el detalle de cualquier evento; lo demas se le oculta en vez de
        llevarle a una pantalla vacia o a un 401.
      */}
      <Tabs.Screen
        name="tickets"
        options={{
          title: "Entradas",
          tabBarItemStyle: { display: isAuthenticated ? "flex" : "none" },
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Perfil",
          tabBarItemStyle: { display: isAuthenticated ? "flex" : "none" },
        }}
      />
    </Tabs>
  );
}
