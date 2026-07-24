import type { EventItem } from "@/src/types";
import { apiDelete, apiGet, apiPost, apiPut, apiUpload } from "@/src/services/api-client";
import {
  buildImageFormData,
  mapApiEventToEventItem,
  mapEventItemToApiPayload,
  type ApiEvent,
} from "@/src/services/api-mappers";

interface EventsListResponse {
  data: {
    events: ApiEvent[];
  };
}

interface EventResponse {
  data: {
    event: ApiEvent;
  };
}

async function uploadLocalImage(eventId: string, uri: string): Promise<void> {
  if (!uri.startsWith("file://") && !uri.startsWith("content://")) {
    return;
  }

  await apiUpload(`/events/${eventId}/images`, buildImageFormData(uri));
}

export async function getEvents(): Promise<EventItem[]> {
  const response = await apiGet<EventsListResponse>("/events");
  return response.data.events.map(mapApiEventToEventItem);
}

export async function getEventById(id: string): Promise<EventItem | undefined> {
  try {
    const response = await apiGet<EventResponse>(`/events/${id}`);
    return mapApiEventToEventItem(response.data.event);
  } catch {
    return undefined;
  }
}

export async function saveEvents(_events: EventItem[]): Promise<void> {
  // Los eventos viven en el servidor; no hay caché local editable.
}

export async function updateEvent(
  id: string,
  updates: Partial<EventItem>,
): Promise<EventItem | null> {
  const payload = mapEventItemToApiPayload(updates);
  const response = await apiPut<EventResponse>(`/events/${id}`, payload);

  if (updates.image) {
    await uploadLocalImage(id, updates.image);
  }

  return mapApiEventToEventItem(response.data.event);
}

export async function createEvent(
  event: Omit<EventItem, "id"> & { id?: string },
): Promise<EventItem> {
  const payload = mapEventItemToApiPayload(event);
  const response = await apiPost<EventResponse>("/events", payload);
  const created = mapApiEventToEventItem(response.data.event);

  if (event.image) {
    await uploadLocalImage(created.id, event.image);
    const refreshed = await getEventById(created.id);
    return refreshed ?? created;
  }

  return created;
}

export async function deleteEvent(id: string): Promise<boolean> {
  await apiDelete(`/events/${id}`);
  return true;
}

export async function decreaseEventAvailability(
  _eventId: string,
  _quantity: number,
): Promise<boolean> {
  return true;
}

export async function getEventsByOrganizer(userId: string): Promise<EventItem[]> {
  const events = await getEvents();
  return events.filter((event) => event.createdBy === userId);
}

export type { EventItem };
