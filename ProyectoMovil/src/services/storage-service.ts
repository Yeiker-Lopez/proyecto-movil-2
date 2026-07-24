import AsyncStorage from "@react-native-async-storage/async-storage";

export const StorageKeys = {
  EVENTS_CACHE: "@eventosmanta:events_cache",
  USER: "@eventosmanta:user",
  USERS: "@eventosmanta:users",
  ACCOUNTS: "@eventosmanta:accounts",
  TICKETS: "@eventosmanta:tickets",
  REVIEWS: "@eventosmanta:reviews",
  FAVORITES: "@eventosmanta:favorites",
  SCAN_HISTORY: "@eventosmanta:scan_history",
  TOKEN: "@eventosmanta:auth_token",
};

export async function saveJSON(key: string, value: any) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn("Error saving to storage", e);
  }
}

export async function loadJSON<T = any>(key: string): Promise<T | null> {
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
