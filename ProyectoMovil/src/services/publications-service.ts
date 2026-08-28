import {
  apiDelete,
  apiGet,
  apiPost,
  apiUpload,
} from "@/src/services/api-client";
import {
  buildImageFormData,
  resolveMediaUrl,
} from "@/src/services/api-mappers";

/**
 * El evento enlazado a una publicacion, resumido.
 *
 * `proximo` lo decide el servidor y no el telefono a proposito: con la fecha
 * del movil —que el usuario puede tener mal puesta— la aplicacion ofreceria
 * comprar la entrada de una fiesta que ya ocurrio.
 */
export interface PublicationEvent {
  id: string;
  titulo: string;
  fecha: string | null;
  precio: number | null;
  imagen: string | null;
  proximo: boolean;
}

export interface Publication {
  id: string;
  texto: string | null;
  fotos: string[];
  creada: string | null;
  totalComentarios: number;
  organizador: { id: string; nombre: string };
  evento: PublicationEvent | null;
}

export interface PublicationComment {
  id: string;
  texto: string;
  creado: string | null;
  autor: { id: string; nombre: string };
  esMio: boolean;
}

interface ApiPublication {
  id: string;
  texto: string | null;
  fotos: string[];
  creada: string | null;
  total_comentarios: number;
  organizador: { id: string; nombre: string | null };
  evento: {
    id: string;
    titulo: string;
    fecha: string | null;
    precio: number | null;
    imagen_url: string | null;
    proximo: boolean;
  } | null;
}

interface ApiComment {
  id: string;
  texto: string;
  creado: string | null;
  autor: { id: string; nombre: string };
  es_mio: boolean;
}

function mapPublication(publicacion: ApiPublication): Publication {
  return {
    id: publicacion.id,
    texto: publicacion.texto,
    // Las rutas llegan relativas, igual que las portadas de los eventos.
    fotos: (publicacion.fotos ?? []).map(resolveMediaUrl),
    creada: publicacion.creada,
    totalComentarios: publicacion.total_comentarios ?? 0,
    organizador: {
      id: publicacion.organizador.id,
      nombre: publicacion.organizador.nombre ?? "Organizador",
    },
    evento: publicacion.evento
      ? {
          id: publicacion.evento.id,
          titulo: publicacion.evento.titulo,
          fecha: publicacion.evento.fecha,
          precio: publicacion.evento.precio,
          imagen: publicacion.evento.imagen_url
            ? resolveMediaUrl(publicacion.evento.imagen_url)
            : null,
          proximo: publicacion.evento.proximo,
        }
      : null,
  };
}

function mapComment(comentario: ApiComment): PublicationComment {
  return {
    id: comentario.id,
    texto: comentario.texto,
    creado: comentario.creado,
    autor: comentario.autor,
    esMio: comentario.es_mio,
  };
}

export interface PublicationsPage {
  publicaciones: Publication[];
  pagina: number;
  ultimaPagina: number;
  total: number;
}

export async function getOrganizerPublications(
  organizadorId: string,
  pagina = 1,
): Promise<PublicationsPage> {
  const respuesta = await apiGet<{
    data: {
      publicaciones: ApiPublication[];
      pagina: number;
      ultima_pagina: number;
      total: number;
    };
  }>(`/organizers/${organizadorId}/publications?page=${pagina}`);

  return {
    publicaciones: respuesta.data.publicaciones.map(mapPublication),
    pagina: respuesta.data.pagina,
    ultimaPagina: respuesta.data.ultima_pagina,
    total: respuesta.data.total,
  };
}

export async function getPublication(id: string): Promise<Publication> {
  const respuesta = await apiGet<{ data: { publicacion: ApiPublication } }>(
    `/publications/${id}`,
  );

  return mapPublication(respuesta.data.publicacion);
}

export async function getPublicationComments(
  id: string,
): Promise<PublicationComment[]> {
  const respuesta = await apiGet<{ data: { comentarios: ApiComment[] } }>(
    `/publications/${id}/comments`,
  );

  return respuesta.data.comentarios.map(mapComment);
}

/** Devuelve el comentario ya creado para poder pintarlo sin recargar la lista. */
export async function commentPublication(
  id: string,
  texto: string,
): Promise<PublicationComment> {
  const respuesta = await apiPost<{ data: { comentario: ApiComment } }>(
    `/publications/${id}/comments`,
    { texto },
  );

  return mapComment(respuesta.data.comentario);
}

export async function deletePublicationComment(id: string): Promise<void> {
  await apiDelete(`/publication-comments/${id}`);
}

export interface CreatePublicationInput {
  fotos: string[];
  texto?: string | null;
  eventoId?: string | null;
}

export async function createPublication(
  datos: CreatePublicationInput,
): Promise<Publication> {
  const respuesta = await apiPost<{ data: { publicacion: ApiPublication } }>(
    "/publications",
    {
      fotos: datos.fotos,
      texto: datos.texto ?? null,
      evento_id: datos.eventoId ?? null,
    },
  );

  return mapPublication(respuesta.data.publicacion);
}

export async function deletePublication(id: string): Promise<void> {
  await apiDelete(`/publications/${id}`);
}

/** Los eventos propios que se pueden enlazar al publicar. */
export interface LinkableEvent {
  id: string;
  titulo: string;
  fecha: string | null;
  imagen: string | null;
  precio: number | null;
  proximo: boolean;
}

export async function getLinkableEvents(): Promise<LinkableEvent[]> {
  const respuesta = await apiGet<{
    data: {
      eventos: {
        id: string;
        titulo: string;
        fecha: string | null;
        imagen_url: string | null;
        precio: number | null;
        proximo: boolean;
      }[];
    };
  }>("/organizer/linkable-events");

  return respuesta.data.eventos.map((evento) => ({
    id: evento.id,
    titulo: evento.titulo,
    fecha: evento.fecha,
    imagen: evento.imagen_url ? resolveMediaUrl(evento.imagen_url) : null,
    precio: evento.precio,
    proximo: evento.proximo,
  }));
}

/**
 * Sube una foto del carrete y devuelve su URL definitiva.
 *
 * Se sube antes de crear la publicacion, no despues: asi se puede quitar una
 * foto del montaje sin haber creado nada, y la publicacion nace ya completa en
 * una sola escritura.
 */
export async function uploadPublicationPhoto(uri: string): Promise<string> {
  const respuesta = await apiUpload<{ data: { url: string } }>(
    "/publications/photos",
    buildImageFormData(uri),
  );

  return respuesta.data.url;
}
