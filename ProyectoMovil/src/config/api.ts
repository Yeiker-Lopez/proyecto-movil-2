import { Platform } from "react-native";

/**
 * URL por defecto si no hay EXPO_PUBLIC_API_URL en .env:
 * - Android emulador: 10.0.2.2
 * - iOS simulador / web: 127.0.0.1
 *
 * Teléfono físico (Expo Go): define en .env la IP Wi‑Fi de tu PC, por ejemplo:
 * EXPO_PUBLIC_API_URL=http://192.168.100.194:8000/api
 */
function getDefaultApiUrl(): string {
  if (Platform.OS === "android") {
    return "http://10.0.2.2:8000/api";
  }

  return "http://127.0.0.1:8000/api";
}

/** Base URL de la API Laravel (sin barra final). */
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") ?? getDefaultApiUrl();
