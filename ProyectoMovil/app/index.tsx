import { Redirect } from "expo-router";

import { usePreferences } from "@/src/context/preferences-context";

/** Adonde va cada opcion de «Abrir la app en». */
const DESTINOS = {
  inicio: "/(tabs)",
  explorar: "/(tabs)/search",
  asistente: "/(tabs)/assistant",
} as const;

/**
 * Puerta de entrada.
 *
 * Espera a que se lean las preferencias antes de redirigir: si no, la
 * aplicacion abriria siempre en Inicio y saltaria a la pestana elegida un
 * instante despues, que se ve como un parpadeo.
 */
export default function IndexRoute() {
  const { pantallaInicio, cargado } = usePreferences();

  if (!cargado) {
    return null;
  }

  return <Redirect href={DESTINOS[pantallaInicio]} />;
}
