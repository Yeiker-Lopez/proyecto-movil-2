import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  apiGet,
  apiPost,
  apiPut,
  ApiError,
  getValidationMessage,
  setAuthToken,
} from "@/src/services/api-client";
import {
  mapApiUserToAuthUser,
  type ApiUser,
} from "@/src/services/api-mappers";
import { loadJSON, StorageKeys } from "@/src/services/storage-service";

export type UserRole = "cliente" | "organizador";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (
    email: string,
    password: string,
  ) => Promise<{ success: boolean; error?: string; isNetworkError?: boolean }>;
  register: (
    name: string,
    email: string,
    password: string,
    confirmPassword: string,
  ) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (
    name: string,
    email: string,
  ) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

interface LoginResponse {
  data: {
    user: ApiUser;
    token: string;
    role?: string;
  };
}

interface MeResponse {
  data: {
    user: ApiUser;
  };
}

async function persistSession(user: AuthUser, token: string) {
  await setAuthToken(token);
  await AsyncStorage.setItem(StorageKeys.USER, JSON.stringify(user));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadSession = async () => {
      try {
        const storedUser = await AsyncStorage.getItem(StorageKeys.USER);
        const token = await loadJSON<string>(StorageKeys.TOKEN);

        if (storedUser && token) {
          setUser(JSON.parse(storedUser));
          try {
            const me = await apiGet<MeResponse>("/me");
            const freshUser = mapApiUserToAuthUser(me.data.user);
            setUser(freshUser);
            await AsyncStorage.setItem(
              StorageKeys.USER,
              JSON.stringify(freshUser),
            );
          } catch {
            setUser(null);
            await setAuthToken(null);
            await AsyncStorage.removeItem(StorageKeys.USER);
          }
        }
      } catch (error) {
        console.warn("No se pudo restaurar la sesión.", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadSession();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const response = await apiPost<LoginResponse>("/login", {
        email: email.trim().toLowerCase(),
        password: password.trim(),
      });

      const sessionUser = mapApiUserToAuthUser(response.data.user);
      await persistSession(sessionUser, response.data.token);
      setUser(sessionUser);
      return { success: true };
    } catch (error) {
      console.warn("Error al iniciar sesión.", error);

      if (error instanceof ApiError && error.isNetworkError) {
        return {
          success: false,
          isNetworkError: true,
          error: error.message,
        };
      }

      return {
        success: false,
        error: getValidationMessage(
          error,
          "Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.",
        ),
      };
    }
  }, []);

  const register = useCallback(
    async (
      name: string,
      email: string,
      password: string,
      confirmPassword: string,
    ) => {
      try {
        const trimmedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();
        const trimmedPassword = password.trim();

        if (!trimmedName) {
          return { success: false, error: "Ingresa tu nombre completo." };
        }
        if (!normalizedEmail.includes("@")) {
          return { success: false, error: "Ingresa un correo válido." };
        }
        if (trimmedPassword.length < 6) {
          return {
            success: false,
            error: "La contraseña debe tener al menos 6 caracteres.",
          };
        }
        if (trimmedPassword !== confirmPassword.trim()) {
          return { success: false, error: "Las contraseñas no coinciden." };
        }

        const response = await apiPost<LoginResponse>("/register", {
          nombre: trimmedName,
          email: normalizedEmail,
          password: trimmedPassword,
          password_confirmation: confirmPassword.trim(),
        });

        const sessionUser = mapApiUserToAuthUser(response.data.user);
        await persistSession(sessionUser, response.data.token);
        setUser(sessionUser);
        return { success: true };
      } catch (error) {
        return {
          success: false,
          error: getValidationMessage(error, "No se pudo crear la cuenta."),
        };
      }
    },
    [],
  );

  const updateProfile = useCallback(
    async (name: string, email: string) => {
      if (!user) {
        return {
          success: false,
          error: "Debes iniciar sesión para editar tu perfil.",
        };
      }

      const trimmedName = name.trim();
      const normalizedEmail = email.trim().toLowerCase();

      if (!trimmedName) {
        return { success: false, error: "Ingresa tu nombre completo." };
      }
      if (!normalizedEmail.includes("@")) {
        return { success: false, error: "Ingresa un correo electrónico válido." };
      }

      try {
        const response = await apiPut<{ data: { user: ApiUser } }>("/me", {
          nombre: trimmedName,
          email: normalizedEmail,
        });

        const updatedUser = mapApiUserToAuthUser(response.data.user);
        setUser(updatedUser);
        await AsyncStorage.setItem(
          StorageKeys.USER,
          JSON.stringify(updatedUser),
        );

        return { success: true };
      } catch (error) {
        return {
          success: false,
          error: getValidationMessage(error, "No se pudo actualizar el perfil."),
        };
      }
    },
    [user],
  );

  const logout = useCallback(async () => {
    try {
      await apiPost("/logout");
    } catch {
      // Si el token expiró, igual limpiamos la sesión local.
    }

    setUser(null);
    await setAuthToken(null);
    await AsyncStorage.removeItem(StorageKeys.USER);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      register,
      updateProfile,
      logout,
    }),
    [isLoading, login, logout, register, updateProfile, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth debe usarse dentro de AuthProvider");
  }

  return context;
}
