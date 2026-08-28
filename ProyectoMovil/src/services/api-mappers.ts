import { API_BASE_URL } from "@/src/config/api";
import type {
  EventItem,
  OrganizerStatus,
  Review,
  Ticket,
  UserRole,
} from "@/src/types";
import { DEFAULT_EVENT_IMAGE } from "@/src/utils/event-helpers";

function getApiOrigin(): string {
  return API_BASE_URL.replace(/\/api\/?$/, "");
}

/** Convierte URLs del servidor (localhost o relativas) para que carguen en el teléfono. */
/**
 * Como `resolveMediaUrl`, pero nulo sigue siendo nulo.
 *
 * `resolveMediaUrl` devuelve una foto de relleno cuando no hay nada, que es lo
 * correcto para el cartel de un evento —una tarjeta sin imagen queda rota— y
 * lo contrario de lo correcto para un avatar: ahi «no hay foto» significa
 * «pinta sus iniciales», no «pinta un paisaje».
 */
export function resolveOptionalMediaUrl(
  url: string | null | undefined,
): string | null {
  return url ? resolveMediaUrl(url) : null;
}

export function resolveMediaUrl(url: string | null | undefined): string {
  if (!url) {
    return DEFAULT_EVENT_IMAGE;
  }

  if (url.startsWith("/")) {
    return `${getApiOrigin()}${url}`;
  }

  try {
    const apiOrigin = new URL(getApiOrigin());
    const parsed = new URL(url);

    if (
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "localhost" ||
      parsed.hostname === "10.0.2.2"
    ) {
      parsed.protocol = apiOrigin.protocol;
      parsed.hostname = apiOrigin.hostname;
      parsed.port = apiOrigin.port;
      return parsed.toString();
    }
  } catch {
    return url;
  }

  return url;
}

export interface ApiUser {
  id: number;
  nombre: string;
  foto_perfil?: string | null;
  galeria?: string[];
  fotos_local?: string[];
  email: string;
  role: string;
  /** `pendiente` | `aprobado` | `rechazado`. Nulo para clientes y admin. */
  estado_organizador?: string | null;
  /** Lo calcula la API: rol de organizador **y** aprobado, o admin. */
  puede_publicar?: boolean;
  motivo_rechazo?: string | null;
  nombre_local?: string | null;
  tipo_eventos?: string | null;
  celular?: string | null;
  created_at?: string;
  cedula?: string | null;
  /** Enmascarada por la API; solo sirve para saber si esta puesta. */
  ciudad?: string | null;
  fecha_nacimiento?: string | null;
}

export interface ApiEvent {
  id: number;
  titulo: string;
  descripcion: string;
  categoria: string;
  fecha: string;
  hora_inicio?: string;
  hora_fin?: string;
  horario?: string | null;
  ciudad: string;
  direccion: string;
  latitud?: number | null;
  longitud?: number | null;
  precio: number;
  capacidad: number;
  disponibles?: number;
  imagen_url?: string | null;
  imagenes_extra?: string[];
  destacado?: boolean;
  promedio_calificacion?: number | null;
  total_resenas?: number;
  organizador_id: number;
  organizador?: { id: number; nombre: string; email?: string };
}

export interface ApiTicket {
  id: number;
  usuario_id: number;
  evento_id: number;
  codigo_unico: string;
  titular: string;
  zona: string;
  cantidad: number;
  precio_pagado: number;
  total_pagado: number;
  escaneado: boolean;
  escaneado_at?: string | null;
  created_at?: string;
  evento?: ApiEvent;
  usuario?: { id: number; nombre: string; email?: string };
}

export interface ApiReview {
  id: number;
  usuario_id: number;
  evento_id: number;
  calificacion: number;
  comentario?: string | null;
  created_at?: string;
  usuario?: { id: number; nombre: string };
}

export function mapApiUserToAuthUser(user: ApiUser) {
  return {
    id: String(user.id),
    name: user.nombre,
    email: user.email,
    // El rol `admin` existe en la API. Antes caia en el `else` y se degradaba
    // a `cliente`, de modo que un administrador perdia sus permisos en la app.
    role:
      user.role === "organizador" || user.role === "admin"
        ? (user.role as UserRole)
        : "cliente",
    // Se toma de la API en vez de deducirlo del rol: un organizador pendiente
    // de revision tiene el rol pero todavia no puede publicar.
    canPublish: user.puede_publicar ?? false,
    organizerStatus: (user.estado_organizador ?? null) as OrganizerStatus,
    rejectionReason: user.motivo_rechazo ?? null,
    venueName: user.nombre_local ?? null,
    // Datos de perfil que la API ya devolvia y este mapeador tiraba. Hacen
    // falta para saber cuanto queda por rellenar y desde cuando existe la
    // cuenta.
    // Sin foto se queda en nulo, **no** en una imagen por defecto: quien no
    // tiene cara sigue teniendo sus iniciales, que es mejor que el paisaje de
    // relleno que devuelve `resolveMediaUrl`.
    photo: resolveOptionalMediaUrl(user.foto_perfil),
    gallery: (user.galeria ?? []).map(resolveMediaUrl),
    venuePhotos: (user.fotos_local ?? []).map(resolveMediaUrl),
    ciudad: user.ciudad ?? null,
    celular: user.celular ?? null,
    cedula: user.cedula ?? null,
    fechaNacimiento: user.fecha_nacimiento ?? null,
    createdAt: user.created_at ?? null,
  };
}

export function mapApiEventToEventItem(event: ApiEvent): EventItem {
  // Sin horario se deja vacio, no se inventa. Antes se devolvia
  // "19:00 - 23:00", que mostraba una hora falsa en lugar de indicar que no
  // hay: el usuario podia presentarse a una hora inexistente.
  const horario =
    event.horario ??
    (event.hora_inicio && event.hora_fin
      ? `${event.hora_inicio} - ${event.hora_fin}`
      : "");

  return {
    id: String(event.id),
    title: event.titulo,
    category: event.categoria as EventItem["category"],
    date: event.fecha,
    time: horario,
    city: event.ciudad,
    address: event.direccion,
    latitude: event.latitud ?? undefined,
    longitude: event.longitud ?? undefined,
    price: Number(event.precio),
    capacity: Number(event.capacidad),
    available: Number(event.disponibles ?? event.capacidad),
    image: resolveMediaUrl(event.imagen_url),
    organizer: event.organizador?.nombre ?? "Organizador",
    description: event.descripcion,
    featured: Boolean(event.destacado),
    createdBy: String(event.organizador_id),
    // La API ya calcula la media con `withAvg`; no se recalcula en el cliente.
    rating: event.promedio_calificacion ?? null,
    reviewCount: event.total_resenas ?? 0,
  };
}

export function mapEventItemToApiPayload(
  event: Partial<EventItem> & {
    date?: string;
    time?: string;
  },
): Record<string, unknown> {
  // Sin horario no se envia ninguno: las dos lineas de abajo solo anaden
  // `hora_inicio` y `hora_fin` al payload si vienen de verdad.
  const times = parseTimeRange(event.time ?? "");

  const payload: Record<string, unknown> = {};

  if (event.title !== undefined) payload.titulo = event.title;
  if (event.description !== undefined) payload.descripcion = event.description;
  if (event.category !== undefined) payload.categoria = event.category;
  if (event.date !== undefined) payload.fecha = event.date;
  if (times.hora_inicio) payload.hora_inicio = times.hora_inicio;
  if (times.hora_fin) payload.hora_fin = times.hora_fin;
  if (event.city !== undefined) payload.ciudad = event.city;
  if (event.address !== undefined) payload.direccion = event.address;
  if (event.latitude !== undefined) payload.latitud = event.latitude;
  if (event.longitude !== undefined) payload.longitud = event.longitude;
  if (event.price !== undefined) payload.precio = event.price ?? 0;
  if (event.capacity !== undefined) payload.capacidad = event.capacity;
  if (event.featured !== undefined) payload.destacado = event.featured;

  if (event.image && event.image.startsWith("http")) {
    payload.imagen_url = event.image;
  }

  return payload;
}

export function mapApiTicketToTicket(ticket: ApiTicket): Ticket {
  return {
    id: String(ticket.id),
    userId: String(ticket.usuario_id),
    eventId: String(ticket.evento_id),
    eventTitle: ticket.evento?.titulo ?? "Evento",
    holder: ticket.titular,
    quantity: ticket.cantidad,
    zone: ticket.zona,
    price: Number(ticket.precio_pagado),
    total: Number(ticket.total_pagado),
    codigo_unico: ticket.codigo_unico,
    scanned: ticket.escaneado,
    createdAt: ticket.created_at ?? new Date().toISOString(),
  };
}

export function mapApiReviewToReview(review: ApiReview): Review {
  return {
    id: String(review.id),
    userId: String(review.usuario_id),
    eventId: String(review.evento_id),
    rating: review.calificacion,
    comment: review.comentario ?? "",
    createdAt: review.created_at ?? new Date().toISOString(),
    userName: review.usuario?.nombre,
  };
}

function parseTimeRange(time: string): { hora_inicio: string; hora_fin: string } {
  const [start, end] = time.split("-").map((part) => part.trim());
  return {
    hora_inicio: start || "19:00",
    hora_fin: end || "23:00",
  };
}

export function buildImageFormData(uri: string): FormData {
  const filename = uri.split("/").pop() ?? `evento-${Date.now()}.jpg`;
  const extension = filename.split(".").pop()?.toLowerCase();
  const mime =
    extension === "png"
      ? "image/png"
      : extension === "webp"
        ? "image/webp"
        : "image/jpeg";

  const formData = new FormData();
  formData.append("imagen", {
    uri,
    name: filename,
    type: mime,
  } as unknown as Blob);

  return formData;
}
