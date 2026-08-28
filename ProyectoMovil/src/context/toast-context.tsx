import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { Animated, Pressable, StyleSheet, Text } from "react-native";

import { useAppColors } from "@/src/context/theme-context";
import { Fuente } from "@/constants/theme";

export type ToastType = "success" | "error" | "info";

interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const TOAST_DURATION_MS = 2800;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const colors = useAppColors();
  const [toast, setToast] = useState<ToastItem | null>(null);
  // `useState` con inicializador perezoso, no `useRef(...).current`: leer
  // `.current` durante el render deja este contexto fuera del compilador de
  // React. El valor se crea una sola vez igual, y aqui la estabilidad esta
  // garantizada, que es justo lo que necesita una animacion.
  const [opacity] = useState(() => new Animated.Value(0));
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const counter = useRef(0);

  const hideToast = useCallback(() => {
    Animated.timing(opacity, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(() => setToast(null));
  }, [opacity]);

  const showToast = useCallback(
    (message: string, type: ToastType = "info") => {
      if (!message.trim()) {
        return;
      }

      if (hideTimer.current) {
        clearTimeout(hideTimer.current);
      }

      counter.current += 1;
      setToast({ id: counter.current, type, message: message.trim() });
      opacity.setValue(0);
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start();

      hideTimer.current = setTimeout(hideToast, TOAST_DURATION_MS);
    },
    [hideToast, opacity],
  );

  const styles = useMemo(() => getStyles(colors), [colors]);

  const toastStyles =
    toast?.type === "success"
      ? styles.success
      : toast?.type === "error"
        ? styles.error
        : styles.info;

  const icon =
    toast?.type === "success" ? "✓" : toast?.type === "error" ? "!" : "i";

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast ? (
        <Animated.View
          pointerEvents="box-none"
          style={[styles.wrapper, { opacity }]}
        >
          <Pressable style={[styles.banner, toastStyles]} onPress={hideToast}>
            <Text style={styles.icon}>{icon}</Text>
            <Text style={styles.message}>{toast.message}</Text>
          </Pressable>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast debe usarse dentro de ToastProvider");
  }
  return context;
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    wrapper: {
      position: "absolute",
      left: 16,
      right: 16,
      bottom: 88,
      zIndex: 9999,
      elevation: 6,
    },
    banner: {
      flexDirection: "row",
      alignItems: "flex-start",
      borderRadius: 14,
      borderWidth: 1,
      paddingHorizontal: 14,
      paddingVertical: 12,
      gap: 10,
      shadowColor: colors.cardShadow,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.09,
      shadowRadius: 12,
      elevation: 6,
    },
    success: {
      backgroundColor: colors.successSoft,
      borderColor: colors.success,
    },
    error: {
      backgroundColor: colors.dangerSoft,
      borderColor: colors.danger,
    },
    info: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
    },
    icon: {
      color: colors.heading,
      fontWeight: "900", fontFamily: Fuente.extra,
      fontSize: 14,
      marginTop: 1,
    },
    message: {
      flex: 1,
      color: colors.heading,
      fontSize: 13,
      lineHeight: 19,
      fontWeight: "600", fontFamily: Fuente.semi,
    },
  });
