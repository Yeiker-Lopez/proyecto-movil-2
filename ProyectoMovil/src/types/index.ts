export type UserRole = "cliente" | "organizador" | "admin";

/** Roles que la API autoriza a publicar y gestionar eventos. */
export const ROLES_ORGANIZADORES: readonly UserRole[] = ["organizador", "admin"];

/**
 * Estado de verificacion del organizador.
 *
 * `null` para clientes y administradores: no les aplica.
 */
export type OrganizerStatus = "pendiente" | "aprobado" | "rechazado" | null;

/** Perfil que elige el usuario al registrarse. */
export type RegistrationProfile = "cliente" | "organizador";

export type EventCategory =
  | "Música"
  | "Arte"
  | "Deporte"
  | "Gastronomía"
  | "Educación"
  | "Fiesta"
  | "Teatro"
  | "Familia"
  | "Negocios"
  | "Comunidad"
  | "Voluntariado"
  | "Otro";

export interface EventItem {
  id: string;
  title: string;
  category: EventCategory | string;
  date: string;
  time: string;
  city: string;
  address: string;
  latitude?: number;
  longitude?: number;
  price: number | null;
  capacity: number;
  available: number;
  image: string;
  organizer: string;
  description: string;
  featured?: boolean;
  createdBy?: string;
  /** Media de las resenas, 1 a 5. `null` si el evento aun no tiene ninguna. */
  rating?: number | null;
  reviewCount?: number;
}

export interface Ticket {
  id: string;
  userId: string;
  eventId: string;
  eventTitle: string;
  holder: string;
  quantity: number;
  zone: string;
  price: number;
  total: number;
  codigo_unico: string;
  scanned: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  userId: string;
  eventId: string;
  rating: number;
  comment: string;
  createdAt: string;
  userName?: string;
}
