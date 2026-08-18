import { apiDelete, apiGet, apiPost } from "@/src/services/api-client";
import {
  mapApiEventToEventItem,
  type ApiEvent,
} from "@/src/services/api-mappers";
import type { EventItem } from "@/src/types";

interface FavoritesResponse {
  data: {
    favorites: ApiEvent[];
  };
}

/**
 * Los eventos favoritos completos.
 *
 * `GET /favorites` ya devuelve el evento entero, no solo su identificador. La
 * pantalla de favoritos cruzaba antes esos ids contra `getEvents()`, que solo
 * trae la primera pagina: un favorito que no estuviera entre los primeros
 * quince eventos no aparecia. Ademas costaba dos peticiones en lugar de una.
 */
export async function getFavoriteEvents(): Promise<EventItem[]> {
  const response = await apiGet<FavoritesResponse>("/favorites");
  return response.data.favorites.map(mapApiEventToEventItem);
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

/**
 * Alterna el favorito y devuelve el estado resultante.
 *
 * El estado actual se recibe por parametro porque la pantalla ya lo tiene en
 * memoria. Antes se consultaba `GET /favorites` —que devuelve el payload
 * completo de cada evento favorito, con sus agregados— solo para averiguar si
 * un identificador estaba en la lista: dos viajes de red por cada pulsacion.
 */
export async function toggleFavorite(
  eventId: string,
  isCurrentlyFavorite: boolean,
): Promise<boolean> {
  if (isCurrentlyFavorite) {
    await apiDelete(`/favorites/${eventId}`);
    return false;
  }

  await apiPost("/favorites", { evento_id: Number(eventId) });
  return true;
}
