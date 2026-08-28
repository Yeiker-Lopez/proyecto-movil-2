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

  /*
   * `allowedRoles` es un rest: su identidad cambia en cada render, asi que
   * como dependencia reejecutaria el efecto siempre. Se compara por valor.
   *
   * La clave se calcula **fuera** del efecto y se usa como unica dependencia,
   * en lugar de silenciar exhaustive-deps: el compilador de React renuncia a
   * optimizar cualquier archivo con una regla de React desactivada, y lo hace
   * en silencio.
   */
  const rolesPermitidos = allowedRoles.join(",");

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    // Autenticado pero sin el rol: vuelve al feed publico.
    if (user && !rolesPermitidos.split(",").includes(user.role)) {
      router.replace("/(tabs)");
    }
  }, [isAuthenticated, user, rolesPermitidos]);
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
