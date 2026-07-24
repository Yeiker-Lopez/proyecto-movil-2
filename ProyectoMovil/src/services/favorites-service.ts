import { apiDelete, apiGet, apiPost } from "@/src/services/api-client";
import { mapApiEventToEventItem, type ApiEvent } from "@/src/services/api-mappers";

interface FavoritesResponse {
  data: {
    favorites: ApiEvent[];
  };
}

export async function getFavoriteIds(userId: string): Promise<string[]> {
  try {
    const response = await apiGet<FavoritesResponse>("/favorites");
    return response.data.favorites.map((event) => String(event.id));
  } catch {
    return [];
  }
}

export async function isFavorite(userId: string, eventId: string): Promise<boolean> {
  const ids = await getFavoriteIds(userId);
  return ids.includes(eventId);
}

export async function toggleFavorite(
  userId: string,
  eventId: string,
): Promise<boolean> {
  const currentlyFavorite = await isFavorite(userId, eventId);

  if (currentlyFavorite) {
    await apiDelete(`/favorites/${eventId}`);
    return false;
  }

  await apiPost("/favorites", { evento_id: Number(eventId) });
  return true;
}

export async function getFavoriteEvents(userId: string) {
  const response = await apiGet<FavoritesResponse>("/favorites");
  return response.data.favorites.map(mapApiEventToEventItem);
}
