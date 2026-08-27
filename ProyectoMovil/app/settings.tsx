import { PreferencesScreen } from "@/src/screens/client/preferences-screen";

/**
 * La ruta sigue llamandose `settings` a proposito: renombrarla obligaria a
 * tocar todos los `router.push("/settings")` repartidos por la aplicacion sin
 * ganar nada. Lo que ve el usuario es «Preferencias».
 */
export default function SettingsRoute() {
  return <PreferencesScreen />;
}
