import type { EventItem } from "@/src/types";
import { apiDelete, apiGet, apiPost, apiPut, apiUpload } from "@/src/services/api-client";
import {
  buildImageFormData,
  mapApiEventToEventItem,
  mapEventItemToApiPayload,
  type ApiEvent,
} from "@/src/services/api-mappers";

interface ApiPagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

interface EventsListResponse {
  data: {
    events: ApiEvent[];
    pagination: ApiPagination;
  };
}

/** Filtros que resuelve el servidor. Los valores son los que espera la API. */
export interface EventFilters {
  q?: string;
  categoria?: string;
  /** `gratis` o `pago`. */
  precio?: string;
  /** `hoy`, `semana` o `mes`. */
  fecha?: string;
  /** Sin esto la API oculta los eventos ya celebrados. */
  incluirPasados?: boolean;
  /**
   * `calificacion` para los mejor valorados, `populares` para los mas
   * vendidos. Sin valor, la API ordena por proximidad de la fecha.
   */
  orden?: "calificacion" | "populares";
  /** Cuantos eventos pedir. La API lo limita a 50. */
  perPage?: number;
  /** Solo los eventos marcados como destacados por el organizador. */
  destacados?: boolean;
}

export interface EventsPage {
  events: EventItem[];
  page: number;
  lastPage: number;
  total: number;
}

function buildEventsQuery(filters: EventFilters, page: number): string {
  const params = new URLSearchParams();

  if (filters.q?.trim()) {
    params.set("q", filters.q.trim());
  }
  if (filters.categoria) {
    params.set("categoria", filters.categoria);
  }
  if (filters.precio) {
    params.set("precio", filters.precio);
  }
  if (filters.fecha) {
    params.set("fecha", filters.fecha);
  }
  if (filters.incluirPasados) {
    params.set("incluir_pasados", "1");
  }
  if (filters.orden) {
    params.set("orden", filters.orden);
  }
  if (filters.perPage) {
    params.set("per_page", String(filters.perPage));
  }
  if (filters.destacados) {
    params.set("destacados", "1");
  }
  if (page > 1) {
    params.set("page", String(page));
  }

  const query = params.toString();

  return query ? `?${query}` : "";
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

/**
 * Una pagina de eventos con sus filtros resueltos en el servidor.
 *
 * La API pagina de 15 en 15 y devuelve los metadatos; ignorarlos dejaba
 * invisible todo lo que pasara del evento numero 15.
 */
export async function getEventsPage(
  filters: EventFilters = {},
  page = 1,
): Promise<EventsPage> {
  const response = await apiGet<EventsListResponse>(
    `/events${buildEventsQuery(filters, page)}`,
  );
  const pagination = response.data.pagination;

  return {
    events: response.data.events.map(mapApiEventToEventItem),
    page: pagination.current_page,
    lastPage: pagination.last_page,
    total: pagination.total,
  };
}

/** Primera pagina, para las pantallas que aun no paginan. */
export async function getEvents(filters: EventFilters = {}): Promise<EventItem[]> {
  const { events } = await getEventsPage(filters);
  return events;
}

export async function getEventById(id: string): Promise<EventItem | undefined> {
  try {
    const response = await apiGet<EventResponse>(`/events/${id}`);
    return mapApiEventToEventItem(response.data.event);
  } catch {
    return undefined;
  }
}

export async function updateEvent(
  id: string,
  updates: Partial<EventItem>,
): Promise<EventItem> {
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

/**
 * Eventos del organizador autenticado, **incluidos los ya celebrados**.
 *
 * Antes se reutilizaba `getEvents()` y se filtraba por autor en el cliente,
 * pero ese listado oculta las fechas pasadas: el panel no mostraba el
 * historico, ni sus asistentes, ni los ingresos ya cerrados. Y solo veia la
 * primera pagina.
 */
export async function getMyEvents(page = 1): Promise<EventsPage> {
  const response = await apiGet<EventsListResponse>(
    `/events/mine${page > 1 ? `?page=${page}` : ""}`,
  );
  const pagination = response.data.pagination;

  return {
    events: response.data.events.map(mapApiEventToEventItem),
    page: pagination.current_page,
    lastPage: pagination.last_page,
    total: pagination.total,
  };
}

/** Todas las paginas, para las pantallas que aun no paginan. */
export async function getAllMyEvents(): Promise<EventItem[]> {
  const primera = await getMyEvents(1);
  const eventos = [...primera.events];

  for (let page = 2; page <= primera.lastPage; page++) {
    const siguiente = await getMyEvents(page);
    eventos.push(...siguiente.events);
  }

  return eventos;
}
