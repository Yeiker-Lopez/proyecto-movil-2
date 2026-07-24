import { useAuth } from "@/src/context/auth-context";
import { router } from "expo-router";
import { useEffect } from "react";

export function useRequireRole(requiredRole: "cliente" | "organizador") {
  const { isAuthenticated, user } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    if (user && user.role !== requiredRole) {
      // si está autenticado pero no tiene el rol requerido, redirige al feed
      router.replace("/(tabs)");
    }
  }, [isAuthenticated, user, requiredRole]);
}
