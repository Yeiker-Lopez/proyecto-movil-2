import type { EventCategory } from "@/src/types";

export const OTHER_CATEGORY = "Otro" as const;

export const EVENT_CATEGORIES: EventCategory[] = [
  "Música",
  "Arte",
  "Deporte",
  "Gastronomía",
  "Educación",
  "Fiesta",
  "Teatro",
  "Familia",
  "Negocios",
  "Comunidad",
  "Voluntariado",
  OTHER_CATEGORY,
];

export const GENRE_CARDS: {
  category: EventCategory;
  label: string;
  image: string;
}[] = [
  {
    category: "Música",
    label: "Música",
    image:
      "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=600&q=80",
  },
  {
    category: "Deporte",
    label: "Deporte",
    image:
      "https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=600&q=80",
  },
  {
    category: "Arte",
    label: "Arte",
    image:
      "https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=600&q=80",
  },
  {
    category: "Gastronomía",
    label: "Gastronomía",
    image:
      "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=600&q=80",
  },
  {
    category: "Educación",
    label: "Educación",
    image:
      "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=600&q=80",
  },
  {
    category: "Fiesta",
    label: "Fiesta",
    image:
      "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=600&q=80",
  },
];

export const DEFAULT_EVENT_IMAGE =
  "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80";

export function formatDisplayDate(date: Date) {
  return date.toLocaleDateString("es-EC", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDisplayTime(date: Date) {
  return date.toLocaleTimeString("es-EC", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function formatStorageDate(date: Date) {
  return date.toISOString().slice(0, 10);
}
