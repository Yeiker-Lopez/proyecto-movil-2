import { Tabs } from "expo-router";
import React from "react";

import { GlassTabBar } from "@/components/glass-tab-bar";
import { useAppColors } from "@/src/context/theme-context";

export default function OrganizerTabLayout() {
  const colors = useAppColors();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
      tabBar={(props) => <GlassTabBar {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: "Inicio" }} />
      <Tabs.Screen name="dashboard" options={{ title: "Panel" }} />
      <Tabs.Screen name="create-event" options={{ title: "Publicar" }} />
      <Tabs.Screen name="settings" options={{ title: "Ajustes" }} />
    </Tabs>
  );
}
