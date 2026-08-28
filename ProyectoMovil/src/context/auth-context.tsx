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
  apiUpload,
  ApiError,
  getValidationMessage,
  setAuthToken,
} from "@/src/services/api-client";
import {
  mapApiUserToAuthUser,
  type ApiUser,
} from "@/src/services/api-mappers";
import { loadJSON, StorageKeys } from "@/src/services/storage-service";

// Se reexporta desde `src/types` en vez de redeclararse: habia dos definiciones
// del mismo tipo y al anadir el rol `admin` en una, la otra dejaba de encajar.
import type {
  OrganizerStatus,
  RegistrationProfile,
  UserRole,
} from "@/src/types";

export type { UserRole };

export interface AuthUser {
  id: string;
  name: string;
  /** Nulo cuando no ha puesto ninguna; entonces valen sus iniciales. */
  photo: string | null;
  /** Suyas, en su perfil. Distintas de las del local, que son del negocio. */
  gallery: string[];
  /** Solo organizadores. Se piden al registrarse y ahora se pueden cambiar. */
  venuePhotos: string[];
  email: string;
  role: UserRole;
  /** Lo decide la API: tener el rol no basta, hay que estar aprobado. */
  canPublish: boolean;
  organizerStatus: OrganizerStatus;
  rejectionReason: string | null;
  venueName: string | null;
  /**
   * Datos de perfil. La API los devolvia desde el principio; el mapeador los
   * descartaba. La cedula llega **enmascarada**, asi que solo sirve para saber
   * si esta puesta, nunca para mostrarla entera.
   */
  ciudad: string | null;
  celular: string | null;
  cedula: string | null;
  fechaNacimiento: string | null;
  createdAt: string | null;
}

/** Datos del formulario de registro, comunes y propios del organizador. */
export interface RegistrationPayload {
  profile: RegistrationProfile;
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  cedula: string;
  celular: string;
  /** `YYYY-MM-DD`. La API exige mayoria de edad. */
  birthDate: string;
  city: string;
  acceptedTerms: boolean;
  /** Solo organizador. */
  venueName?: string;
  eventTypes?: string;
  /** RUC de 13 digitos terminado en 001, para poder facturar. */
  ruc?: string;
  venueAddress?: string;
  /** Web o red social del local. Opcional. */
  venueLink?: string;
  /** URIs locales de las fotos del local. */
  venuePhotos?: string[];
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
    payload: RegistrationPayload,
  ) => Promise<{ success: boolean; error?: string; pendingReview?: boolean }>;
  updateProfile: (
    name: string,
    email: string,
  ) => Promise<{ success: boolean; error?: string }>;
  /**
   * Reemplaza el usuario en memoria y en disco con el que devuelve la API.
   *
   * Lo usan las subidas de fotos: el servidor responde con el usuario ya
   * actualizado, asi que la pantalla no tiene que recomponerlo por su cuenta
   * ni volver a pedirlo. Sin esto, la foto nueva se veria en la pantalla que
   * la subio y en ninguna otra hasta reiniciar.
   */
  applyUser: (usuario: AuthUser) => Promise<void>;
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

/**
 * Arma el `multipart/form-data` del registro de organizador.
 *
 * Las fotos del local van como archivos, asi que no vale un JSON. React Native
 * espera `{ uri, name, type }` en lugar de un `File` del navegador.
 */
function buildRegistrationForm(payload: RegistrationPayload): FormData {
  const form = new FormData();

  form.append("perfil", payload.profile);
  form.append("nombre", payload.name.trim());
  form.append("email", payload.email.trim().toLowerCase());
  form.append("password", payload.password);
  form.append("password_confirmation", payload.confirmPassword);
  form.append("cedula", payload.cedula.trim());
  form.append("celular", payload.celular.trim());
  form.append("fecha_nacimiento", payload.birthDate);
  form.append("ciudad", payload.city.trim());
  form.append("acepta_terminos", payload.acceptedTerms ? "1" : "0");
  form.append("nombre_local", payload.venueName?.trim() ?? "");
  form.append("tipo_eventos", payload.eventTypes?.trim() ?? "");
  form.append("ruc", payload.ruc?.trim() ?? "");
  form.append("direccion_local", payload.venueAddress?.trim() ?? "");

  // El enlace es opcional: se omite en vez de enviarse vacio para que la API
  // guarde null y no una cadena en blanco.
  if (payload.venueLink?.trim()) {
    form.append("web_o_red", payload.venueLink.trim());
  }

  (payload.venuePhotos ?? []).forEach((uri, indice) => {
    const extension = uri.split(".").pop()?.toLowerCase() ?? "jpg";
    form.append("fotos_local[]", {
      uri,
      name: `local-${indice + 1}.${extension}`,
      type: extension === "png" ? "image/png" : "image/jpeg",
    } as unknown as Blob);
  });

  return form;
}

async function persistSession(user: AuthUser, token: string) {
  await setAuthToken(token);
  await AsyncStorage.setItem(StorageKeys.USER, JSON.stringify(user));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    /*
     * Cada `try` envuelve solo la llamada que puede fallar, y las condiciones
     * se resuelven fuera de ellos.
     *
     * No es estilo: el compilador de React se rinde ante un `finally` y ante
     * operadores logicos dentro de un `try`, y al rendirse deja sin memoizar
     * este contexto, que envuelve la aplicacion entera. Lo hace en silencio.
     * `node scripts/auditar-compilador.js src/context/auth-context.tsx` lo
     * comprueba.
     */
    const loadSession = async () => {
      let almacenado: string | null = null;
      let token: string | null = null;

      try {
        almacenado = await AsyncStorage.getItem(StorageKeys.USER);
        token = await loadJSON<string>(StorageKeys.TOKEN);
      } catch (error) {
        console.warn("No se pudo restaurar la sesión.", error);
      }

      if (!almacenado || !token) {
        setIsLoading(false);
        return;
      }

      let usuarioGuardado: AuthUser | null = null;

      try {
        usuarioGuardado = JSON.parse(almacenado) as AuthUser;
      } catch (error) {
        console.warn("No se pudo restaurar la sesión.", error);
      }

      if (!usuarioGuardado) {
        setIsLoading(false);
        return;
      }

      // La sesion guardada se pinta ya, y se refresca contra la API: el rol o
      // el estado de verificacion pueden haber cambiado desde la ultima vez.
      setUser(usuarioGuardado);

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

      setIsLoading(false);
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

  const register = useCallback(async (payload: RegistrationPayload) => {
    // La validacion de forma la hace `validateRegistrationForm` en la pantalla;
    // aqui solo se arma la peticion. La API vuelve a validarlo todo.
    const esOrganizador = payload.profile === "organizador";

    // El ternario se resuelve fuera del `try`, envuelto en una funcion para no
    // adelantar la llamada: dentro de un `try`, una expresion condicional deja
    // el archivo entero fuera del compilador de React, y en silencio.
    const enviarRegistro = esOrganizador
      ? () =>
          apiUpload<LoginResponse>("/register", buildRegistrationForm(payload))
      : () =>
          apiPost<LoginResponse>("/register", {
            perfil: payload.profile,
            nombre: payload.name.trim(),
            email: payload.email.trim().toLowerCase(),
            password: payload.password,
            password_confirmation: payload.confirmPassword,
            cedula: payload.cedula.trim(),
            celular: payload.celular.trim(),
            fecha_nacimiento: payload.birthDate,
            ciudad: payload.city.trim(),
            acepta_terminos: payload.acceptedTerms,
          });

    let response;

    try {
      response = await enviarRegistro();
    } catch (error) {
      return {
        success: false,
        error: getValidationMessage(error, "No se pudo crear la cuenta."),
      };
    }

    const sessionUser = mapApiUserToAuthUser(response.data.user);
    await persistSession(sessionUser, response.data.token);
    setUser(sessionUser);

    return {
      success: true,
      pendingReview: sessionUser.organizerStatus === "pendiente",
    };
  }, []);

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

  /** Guarda el usuario que devuelve la API tras subir o quitar una foto. */
  const applyUser = useCallback(async (usuario: AuthUser) => {
    setUser(usuario);
    await AsyncStorage.setItem(StorageKeys.USER, JSON.stringify(usuario));
  }, []);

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
      applyUser,
      logout,
    }),
    [applyUser, isLoading, login, logout, register, updateProfile, user],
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
