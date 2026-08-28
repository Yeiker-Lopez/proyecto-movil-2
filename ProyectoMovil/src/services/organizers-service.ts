import { apiDelete, apiGet, apiPost } from "@/src/services/api-client";
import {
  mapApiEventToEventItem,
  resolveMediaUrl,
  resolveOptionalMediaUrl,
  type ApiEvent,
} from "@/src/services/api-mappers";
import type { EventItem } from "@/src/types";

/**
 * Perfil publico de un organizador.
 *
 * Deliberadamente no trae correo, celular ni cedula: la API los deja fuera
 * porque este recurso se puede pedir sin sesion.
 */
export interface OrganizerProfile {
  id: string;
  nombre: string;
  foto: string | null;
  /** Suyas, distintas de las del local. */
  galeria: string[];
  nombreLocal: string | null;
  tipoEventos: string | null;
  webORed: string | null;
  ciudad: string | null;
  verificado: boolean;
  eventosPublicados: number;
  seguidores: number;
  miembroDesde: string | null;
  loSigo: boolean;
  /** Se piden en el registro y hasta ahora no las devolvia nadie. */
  fotosLocal: string[];
  totalResenas: number;
  promedioCalificacion: number | null;
}

interface ApiOrganizer {
  id: number;
  nombre: string;
  foto_perfil: string | null;
  galeria: string[];
  nombre_local: string | null;
  tipo_eventos: string | null;
  web_o_red: string | null;
  ciudad: string | null;
  verificado: boolean;
  eventos_publicados: number;
  seguidores: number;
  miembro_desde: string | null;
  lo_sigo: boolean;
  fotos_local: string[];
  total_resenas: number;
  promedio_calificacion: number | null;
}

function mapOrganizer(organizador: ApiOrganizer): OrganizerProfile {
  return {
    id: String(organizador.id),
    nombre: organizador.nombre,
    foto: resolveOptionalMediaUrl(organizador.foto_perfil),
    galeria: (organizador.galeria ?? []).map(resolveMediaUrl),
    nombreLocal: organizador.nombre_local,
    tipoEventos: organizador.tipo_eventos,
    webORed: organizador.web_o_red,
    ciudad: organizador.ciudad,
    verificado: organizador.verificado,
    eventosPublicados: organizador.eventos_publicados,
    seguidores: organizador.seguidores,
    miembroDesde: organizador.miembro_desde,
    loSigo: organizador.lo_sigo,
    // Las rutas llegan relativas: hay que resolverlas contra el origen de la
    // API, igual que las portadas de los eventos.
    fotosLocal: (organizador.fotos_local ?? []).map(resolveMediaUrl),
    totalResenas: organizador.total_resenas ?? 0,
    promedioCalificacion: organizador.promedio_calificacion ?? null,
  };
}

export async function getOrganizerProfile(
  id: string,
): Promise<OrganizerProfile> {
  const respuesta = await apiGet<{ data: { organizador: ApiOrganizer } }>(
    `/organizers/${id}`,
  );

  return mapOrganizer(respuesta.data.organizador);
}

export interface OrganizerEventsPage {
  eventos: EventItem[];
  pagina: number;
  ultimaPagina: number;
  total: number;
}

export async function getOrganizerEvents(
  id: string,
  pagina = 1,
): Promise<OrganizerEventsPage> {
  const respuesta = await apiGet<{
    data: {
      eventos: ApiEvent[];
      meta: { pagina: number; ultima_pagina: number; total: number };
    };
  }>(`/organizers/${id}/events?page=${pagina}`);

  return {
    eventos: respuesta.data.eventos.map(mapApiEventToEventItem),
    pagina: respuesta.data.meta.pagina,
    ultimaPagina: respuesta.data.meta.ultima_pagina,
    total: respuesta.data.meta.total,
  };
}

/**
 * Seguir y dejar de seguir devuelven el perfil ya actualizado.
 *
 * Asi la pantalla no tiene que recalcular el contador por su cuenta ni pedir
 * el perfil otra vez: el numero que pinta es el que dice la base de datos.
 */
export async function followOrganizer(id: string): Promise<OrganizerProfile> {
  const respuesta = await apiPost<{ data: { organizador: ApiOrganizer } }>(
    `/organizers/${id}/follow`,
    {},
  );

  return mapOrganizer(respuesta.data.organizador);
}

export async function unfollowOrganizer(id: string): Promise<OrganizerProfile> {
  const respuesta = await apiDelete<{ data: { organizador: ApiOrganizer } }>(
    `/organizers/${id}/follow`,
  );

  return mapOrganizer(respuesta.data.organizador);
}

/** Los organizadores que sigue quien tiene la sesion abierta. */
export async function getFollowedOrganizers(): Promise<OrganizerProfile[]> {
  const respuesta = await apiGet<{ data: { organizadores: ApiOrganizer[] } }>(
    "/me/following",
  );

  return respuesta.data.organizadores.map(mapOrganizer);
}

/** Una resena de cualquiera de sus eventos. */
export interface OrganizerReview {
  id: string;
  calificacion: number;
  comentario: string | null;
  fecha: string | null;
  autor: string;
  evento: string;
}

interface ApiReview {
  id: number;
  calificacion: number;
  comentario: string | null;
  created_at: string | null;
  usuario?: { id: number; nombre: string } | null;
  evento?: { id: number; titulo: string } | null;
}

export async function getOrganizerReviews(
  id: string,
  pagina = 1,
): Promise<OrganizerReview[]> {
  const respuesta = await apiGet<{ data: { resenas: ApiReview[] } }>(
    `/organizers/${id}/reviews?page=${pagina}`,
  );

  return respuesta.data.resenas.map((resena) => ({
    id: String(resena.id),
    calificacion: resena.calificacion,
    comentario: resena.comentario,
    fecha: resena.created_at,
    autor: resena.usuario?.nombre ?? "Alguien",
    evento: resena.evento?.titulo ?? "",
  }));
}
