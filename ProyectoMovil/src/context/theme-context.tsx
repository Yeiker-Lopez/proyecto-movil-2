import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Theme,
  ThemeProvider as NavigationThemeProvider,
} from "@react-navigation/native";
import { useColorScheme as useRNColorScheme } from "react-native";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { AppThemeColors, NavigationDarkTheme, NavigationLightTheme } from "@/constants/theme";

export type AppThemeMode = "light" | "dark" | "system";

const STORAGE_KEY = "@eventosmanta:theme-mode";

interface ThemeContextValue {
  mode: AppThemeMode;
  effectiveMode: "light" | "dark";
  setMode: (mode: AppThemeMode) => Promise<void>;
  toggleMode: () => Promise<void>;
  theme: Theme;
  colors: typeof AppThemeColors.light;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useRNColorScheme() ?? "light";
  const [mode, setModeState] = useState<AppThemeMode>("system");

  useEffect(() => {
    (async () => {
      let almacenado: string | null = null;

      try {
        almacenado = await AsyncStorage.getItem(STORAGE_KEY);
      } catch (error) {
        console.warn("No se pudo cargar la configuración de tema.", error);
      }

      // La comprobacion va fuera del `try`: una cadena de operadores logicos
      // dentro de uno deja este contexto fuera del compilador de React, y sin
      // aviso. Se valida el valor porque en disco puede haber cualquier cosa.
      if (
        almacenado === "light" ||
        almacenado === "dark" ||
        almacenado === "system"
      ) {
        setModeState(almacenado);
      }
    })();
  }, []);

  const effectiveMode = mode === "system" ? systemScheme : mode;

  const setMode = useCallback(async (newMode: AppThemeMode) => {
    setModeState(newMode);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, newMode);
    } catch (error) {
      console.warn("No se pudo guardar la configuración de tema.", error);
    }
  }, []);

  const toggleMode = useCallback(async () => {
    const nextMode = effectiveMode === "dark" ? "light" : "dark";
    await setMode(nextMode);
  }, [effectiveMode, setMode]);

  const theme = useMemo(
    () => (effectiveMode === "dark" ? NavigationDarkTheme : NavigationLightTheme),
    [effectiveMode],
  );

  const value = useMemo(
    () => ({
      mode,
      effectiveMode,
      setMode,
      toggleMode,
      theme,
      colors: AppThemeColors[effectiveMode],
    }),
    [mode, effectiveMode, setMode, toggleMode, theme],
  );

  return (
    <ThemeContext.Provider value={value}>
      <NavigationThemeProvider value={theme}>{children}</NavigationThemeProvider>
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useAppTheme debe usarse dentro de AppThemeProvider");
  }
  return context;
}

export function useAppColors() {
  return useAppTheme().colors;
}
