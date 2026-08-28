import { API_BASE_URL } from "@/src/config/api";
import { loadJSON, removeItem, StorageKeys } from "@/src/services/storage-service";

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;
  isNetworkError?: boolean;

  constructor(
    message: string,
    status: number,
    errors?: Record<string, string[]>,
    isNetworkError = false,
  ) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.isNetworkError = isNetworkError;
  }
}

interface ApiSuccessResponse<T> {
  success: true;
  data?: T;
  message?: string;
  valid?: boolean;
}

interface ApiErrorResponse {
  success: false;
  message?: string;
  errors?: Record<string, string[]>;
}

async function getAuthToken(): Promise<string | null> {
  return loadJSON<string>(StorageKeys.TOKEN);
}

export async function setAuthToken(token: string | null): Promise<void> {
  if (token) {
    const { saveJSON } = await import("@/src/services/storage-service");
    await saveJSON(StorageKeys.TOKEN, token);
    return;
  }
  await removeItem(StorageKeys.TOKEN);
}

async function parseResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  let payload: ApiSuccessResponse<T> | ApiErrorResponse | null = null;

  if (text) {
    try {
      payload = JSON.parse(text) as ApiSuccessResponse<T> | ApiErrorResponse;
    } catch {
      throw new ApiError("Respuesta inválida del servidor.", response.status);
    }
  }

  if (!response.ok || payload?.success === false) {
    const message =
      (payload && "message" in payload && payload.message) ||
      `Error del servidor (${response.status}).`;
    const errors =
      payload && "errors" in payload ? payload.errors : undefined;
    throw new ApiError(message, response.status, errors);
  }

  return payload as T;
}

function buildHeaders(token: string | null, json = true): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (json) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  json = true,
): Promise<T> {
  const token = await getAuthToken();

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...buildHeaders(token, json),
        ...(options.headers as Record<string, string> | undefined),
      },
    });

    return parseResponse<T>(response);
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    throw new ApiError(
      "No se pudo conectar con el servidor. Revisa tu conexión.",
      0,
      undefined,
      true,
    );
  }
}

export async function apiGet<T>(path: string): Promise<T> {
  return apiRequest<T>(path, { method: "GET" });
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return apiRequest<T>(path, {
    method: "POST",
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

export async function apiPut<T>(path: string, body: unknown): Promise<T> {
  return apiRequest<T>(path, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

/**
 * DELETE, con cuerpo opcional.
 *
 * Lo necesita quitar una foto de una lista: la identifica su URL, que es
 * demasiado larga y con demasiados caracteres raros para ir en la ruta.
 */
export async function apiDelete<T>(
  path: string,
  body?: unknown,
): Promise<T> {
  return apiRequest<T>(path, {
    method: "DELETE",
    ...(body === undefined ? null : { body: JSON.stringify(body) }),
  });
}

export async function apiUpload<T>(path: string, formData: FormData): Promise<T> {
  const token = await getAuthToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: buildHeaders(token, false),
    body: formData,
  });

  return parseResponse<T>(response);
}

export function getValidationMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.errors) {
      const first = Object.values(error.errors)[0]?.[0];
      if (first) {
        return first;
      }
    }
    return error.message || fallback;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
