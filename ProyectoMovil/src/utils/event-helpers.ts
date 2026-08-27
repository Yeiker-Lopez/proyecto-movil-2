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

/**
 * Fecha corta a partir de un `YYYY-MM-DD`, como «15 nov».
 *
 * Recibe la cadena y no un `Date` a proposito: construir el objeto con
 * `new Date("2026-11-15")` lo interpreta como medianoche UTC y en Ecuador
 * (UTC-5) devuelve el dia anterior. Se parte la cadena y se construye la fecha
 * en horario local.
 */
export function formatShortDate(fechaISO: string) {
  const [ano, mes, dia] = fechaISO.split("-").map(Number);

  if (!ano || !mes || !dia) {
    return fechaISO;
  }

  return new Date(ano, mes - 1, dia).toLocaleDateString("es-EC", {
    day: "numeric",
    month: "short",
  });
}

export function formatDisplayTime(date: Date) {
  return date.toLocaleTimeString("es-EC", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/**
 * Fecha en formato `YYYY-MM-DD` según el huso horario del dispositivo.
 *
 * No se usa `toISOString()` porque convierte a UTC: en Ecuador (UTC-5) una
 * fecha seleccionada a partir de las 19:00 se guardaría con el día siguiente.
 */
export function formatStorageDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export const DATE_FILTERS = ["Hoy", "Esta semana", "Este mes"] as const;

export type DateFilter = (typeof DATE_FILTERS)[number];

export const PRICE_FILTERS = ["Gratis", "De pago"] as const;

export type PriceFilter = (typeof PRICE_FILTERS)[number];

/**
 * Traduccion de las etiquetas visibles a los valores que espera la API.
 *
 * Se mantienen aparte de las etiquetas a proposito: reformular «Esta semana»
 * en la interfaz no debe romper el filtrado del servidor.
 */
const DATE_FILTER_PARAMS: Record<DateFilter, string> = {
  Hoy: "hoy",
  "Esta semana": "semana",
  "Este mes": "mes",
};

const PRICE_FILTER_PARAMS: Record<PriceFilter, string> = {
  Gratis: "gratis",
  "De pago": "pago",
};

export function dateFilterToParam(filter: DateFilter | null): string | undefined {
  return filter ? DATE_FILTER_PARAMS[filter] : undefined;
}

export function priceFilterToParam(filter: PriceFilter | null): string | undefined {
  return filter ? PRICE_FILTER_PARAMS[filter] : undefined;
}

/**
 * Traduccion inversa: del valor de la API a la etiqueta visible.
 *
 * La necesita «Explorar» cuando llega desde una seccion de la portada con un
 * filtro ya aplicado. Devuelve `null` ante cualquier valor desconocido, de
 * modo que un enlace mal formado deja la pantalla sin filtrar en vez de en un
 * estado imposible.
 */
export function paramToDateFilter(value?: string | null): DateFilter | null {
  const encontrado = DATE_FILTERS.find(
    (filtro) => DATE_FILTER_PARAMS[filtro] === value,
  );

  return encontrado ?? null;
}

export function paramToPriceFilter(value?: string | null): PriceFilter | null {
  const encontrado = PRICE_FILTERS.find(
    (filtro) => PRICE_FILTER_PARAMS[filtro] === value,
  );

  return encontrado ?? null;
}

/**
 * Lunes y domingo de la semana a la que pertenece `reference`, como fechas
 * `YYYY-MM-DD`. La semana empieza en lunes para coincidir con el
 * `startOfWeek()` de Carbon que usa la API.
 */
function getWeekRange(reference: Date): { start: string; end: string } {
  const daysFromMonday = (reference.getDay() + 6) % 7;

  const monday = new Date(reference);
  monday.setDate(reference.getDate() - daysFromMonday);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  return { start: formatStorageDate(monday), end: formatStorageDate(sunday) };
}

/**
 * Indica si un evento cae dentro del filtro de fecha seleccionado.
 *
 * `eventDate` llega de la API como `YYYY-MM-DD`, formato que se puede comparar
 * lexicográficamente sin construir objetos `Date` intermedios.
 *
 * @param today Inyectable para poder cubrir la función con pruebas.
 */
export function matchesDateFilter(
  eventDate: string,
  filter: DateFilter | null,
  today: Date = new Date(),
): boolean {
  switch (filter) {
    case "Hoy":
      return eventDate === formatStorageDate(today);

    case "Esta semana": {
      const { start, end } = getWeekRange(today);

      return eventDate >= start && eventDate <= end;
    }

    case "Este mes":
      return eventDate.startsWith(formatStorageDate(today).slice(0, 7));

    default:
      return true;
  }
}
