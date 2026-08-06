import { apiDelete, apiGet, apiPost } from "@/src/services/api-client";
import type { ApiEvent } from "@/src/services/api-mappers";

interface FavoritesResponse {
  data: {
    favorites: ApiEvent[];
  };
}

/**
 * Identificadores de los eventos marcados como favoritos.
 *
 * `GET /favorites` está acotado al portador del token, de modo que estas
 * funciones no necesitan recibir el usuario.
 */
export async function getFavoriteIds(): Promise<string[]> {
  try {
    const response = await apiGet<FavoritesResponse>("/favorites");
    return response.data.favorites.map((event) => String(event.id));
  } catch {
    return [];
  }
}

export async function isFavorite(eventId: string): Promise<boolean> {
  const ids = await getFavoriteIds();
  return ids.includes(eventId);
}

export async function toggleFavorite(eventId: string): Promise<boolean> {
  const currentlyFavorite = await isFavorite(eventId);

  if (currentlyFavorite) {
    await apiDelete(`/favorites/${eventId}`);
    return false;
  }

  await apiPost("/favorites", { evento_id: Number(eventId) });
  return true;
}
