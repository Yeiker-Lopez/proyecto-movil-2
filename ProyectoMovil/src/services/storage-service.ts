import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Claves persistidas en el dispositivo.
 *
 * Solo la sesión vive en local: el resto del estado (eventos, entradas,
 * favoritos y reseñas) es responsabilidad de la API.
 */
export const StorageKeys = {
  USER: "@eventosmanta:user",
  TOKEN: "@eventosmanta:auth_token",
};

export async function saveJSON(key: string, value: unknown) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn("Error saving to storage", e);
  }
}

export async function loadJSON<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch (e) {
    console.warn("Error loading from storage", e);
    return null;
  }
}

export async function removeItem(key: string) {
  try {
    await AsyncStorage.removeItem(key);
  } catch (e) {
    console.warn("Error removing storage key", e);
  }
}
