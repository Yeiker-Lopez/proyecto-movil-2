export type UserRole = "cliente" | "organizador";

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

export interface StoredAccount {
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
  password: string;
}
