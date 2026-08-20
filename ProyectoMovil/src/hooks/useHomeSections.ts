import { useCallback, useRef, useState } from "react";

import { getEventsPage, type EventFilters } from "@/src/services/events-service";
import type { EventItem } from "@/src/types";

/**
 * Cuantos eventos pide cada seccion.
 *
 * La cuadricula apila tres por columna, asi que nueve son exactamente tres
 * columnas: el usuario percibe que hay mas contenido al lado sin que la
 * portada dispare peticiones enormes.
 */
const POR_SECCION = 9;

export interface HomeSection {
  id: string;
  title: string;
  /** Texto corto bajo el titulo. Explica el criterio de la seccion. */
  subtitle: string;
  events: EventItem[];
  /** Filtros con los que la pantalla «Explorar» reproduce esta seccion. */
  exploreFilters?: Record<string, string>;
}

/**
 * Definicion de cada seccion de la portada.
 *
 * El orden de este arreglo es el orden en pantalla. Cada una se resuelve con
 * su propia peticion y con sus propios filtros: es el servidor quien decide
 * que entra en «Hoy» o en «Mejor valorados», no el movil recortando una lista
 * que ya se habia traido entera.
 */
const DEFINICIONES: {
  id: string;
  title: string;
  subtitle: string;
  filters: EventFilters;
  exploreFilters?: Record<string, string>;
}[] = [
  {
    id: "hoy",
    title: "Hoy en Manta",
    subtitle: "Empiezan en las próximas horas",
    filters: { fecha: "hoy", perPage: POR_SECCION },
    exploreFilters: { fecha: "hoy" },
  },
  {
    id: "destacados",
    title: "Destacados",
    subtitle: "Seleccionados por su organizador",
    filters: { destacados: true, perPage: POR_SECCION },
  },
  {
    id: "mejores",
    title: "Mejor valorados",
    subtitle: "Los que más gustaron al público",
    filters: { orden: "calificacion", perPage: POR_SECCION },
  },
  {
    id: "gratis",
    title: "Entrada libre",
    subtitle: "Sin costo, solo llegar",
    filters: { precio: "gratis", perPage: POR_SECCION },
    exploreFilters: { precio: "gratis" },
  },
  {
    id: "semana",
    title: "Esta semana",
    subtitle: "Para organizar los próximos días",
    filters: { fecha: "semana", perPage: POR_SECCION },
    exploreFilters: { fecha: "semana" },
  },
  {
    id: "populares",
    title: "Los más vendidos",
    subtitle: "Las entradas que más salen",
    filters: { orden: "populares", perPage: POR_SECCION },
  },
];

/**
 * Cuanto tiempo se considera fresca la portada.
 *
 * Cada carga son seis peticiones. Sin este margen, volver a la pestana de
 * inicio desde cualquier otra las repetiria todas, y en datos moviles eso se
 * nota tanto en la factura como en la espera.
 */
const FRESCURA_MS = 60_000;

interface Estado {
  sections: HomeSection[];
  loading: boolean;
  error: string | null;
}

const ESTADO_INICIAL: Estado = {
  sections: [],
  loading: true,
  error: null,
};

/**
 * Carga las secciones de la portada.
 *
 * Las peticiones van en paralelo, no en cadena: son seis y encadenadas
 * sumarian seis viajes de red antes de pintar nada. Se usa `allSettled` porque
 * una seccion que falle no debe dejar la portada vacia; simplemente no se
 * muestra. Solo se considera error el caso en que fallan todas, que es el
 * sintoma real de estar sin conexion.
 */
export function useHomeSections() {
  const [estado, setEstado] = useState<Estado>(ESTADO_INICIAL);
  const cargadoEn = useRef(0);

  const load = useCallback(async () => {
    const resultados = await Promise.allSettled(
      DEFINICIONES.map((definicion) => getEventsPage(definicion.filters, 1)),
    );

    const secciones: HomeSection[] = [];
    let fallidas = 0;

    resultados.forEach((resultado, indice) => {
      const definicion = DEFINICIONES[indice];

      if (resultado.status === "rejected") {
        fallidas += 1;
        return;
      }

      // Una seccion sin eventos no se pinta: un titulo sobre un hueco parece
      // un fallo de carga.
      if (resultado.value.events.length === 0) {
        return;
      }

      secciones.push({
        id: definicion.id,
        title: definicion.title,
        subtitle: definicion.subtitle,
        events: resultado.value.events,
        exploreFilters: definicion.exploreFilters,
      });
    });

    const todasFallaron = fallidas === DEFINICIONES.length;

    // Un fallo total no marca la portada como fresca: al volver hay que
    // reintentar, no quedarse sesenta segundos mostrando el error.
    cargadoEn.current = todasFallaron ? 0 : Date.now();

    setEstado({
      sections: secciones,
      loading: false,
      error: todasFallaron
        ? "No pudimos cargar los eventos. Revisa tu conexión e intenta de nuevo."
        : null,
    });
  }, []);

  /** Recarga solo si los datos ya envejecieron. La usa el foco de la pantalla. */
  const loadIfStale = useCallback(async () => {
    if (Date.now() - cargadoEn.current < FRESCURA_MS) {
      return;
    }

    await load();
  }, [load]);

  return { ...estado, load, loadIfStale };
}
