import { useAuth } from "@/src/context/auth-context";
import type { UserRole } from "@/src/types";
import { router } from "expo-router";
import { useEffect } from "react";

/**
 * Restringe una zona a uno o varios roles.
 *
 * El administrador entra en la zona del organizador, asi que se acepta una
 * lista y no un rol unico.
 */
export function useRequireRole(...allowedRoles: UserRole[]) {
  const { isAuthenticated, user } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    // Autenticado pero sin el rol: vuelve al feed publico.
    if (user && !allowedRoles.includes(user.role)) {
      router.replace("/(tabs)");
    }
    // `allowedRoles` es un rest, asi que su identidad cambia en cada render;
    // se compara por valor para no reejecutar el efecto sin motivo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user, allowedRoles.join(",")]);
}

/** Protege pantallas que cualquier usuario autenticado puede usar. */
export function useRequireAuth() {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthenticated]);
}
