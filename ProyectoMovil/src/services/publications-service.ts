import {
  apiDelete,
  apiGet,
  apiPost,
  apiUpload,
} from "@/src/services/api-client";
import {
  resolveMediaUrl,
  resolveOptionalMediaUrl,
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

/**
 * Una pieza del carrete.
 *
 * El tipo lo manda el servidor, que es quien vio el archivo. Deducirlo de la
 * extension aqui es fragil: una URL firmada o con parametros deja de terminar
 * en `.mp4` y el reproductor no aparece.
 */
export interface PublicationMedia {
  tipo: "foto" | "video";
  url: string;
}

export interface Publication {
  id: string;
  texto: string | null;
  medios: PublicationMedia[];
  creada: string | null;
  totalComentarios: number;
  organizador: { id: string; nombre: string; foto: string | null };
  evento: PublicationEvent | null;
}

export interface PublicationComment {
  id: string;
  texto: string;
  creado: string | null;
  autor: { id: string; nombre: string; foto: string | null };
  esMio: boolean;
}

interface ApiPublication {
  id: string;
  texto: string | null;
  medios: { tipo: "foto" | "video"; url: string }[];
  creada: string | null;
  total_comentarios: number;
  organizador: {
    id: string;
    nombre: string | null;
    foto_perfil: string | null;
  };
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
  autor: { id: string; nombre: string; foto_perfil: string | null };
  es_mio: boolean;
}

function mapPublication(publicacion: ApiPublication): Publication {
  return {
    id: publicacion.id,
    texto: publicacion.texto,
    // Las rutas llegan relativas, igual que las portadas de los eventos.
    medios: (publicacion.medios ?? []).map((medio) => ({
      tipo: medio.tipo,
      url: resolveMediaUrl(medio.url),
    })),
    creada: publicacion.creada,
    totalComentarios: publicacion.total_comentarios ?? 0,
    organizador: {
      id: publicacion.organizador.id,
      nombre: publicacion.organizador.nombre ?? "Organizador",
      foto: resolveOptionalMediaUrl(publicacion.organizador.foto_perfil),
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
    autor: {
      id: comentario.autor.id,
      nombre: comentario.autor.nombre,
      foto: resolveOptionalMediaUrl(comentario.autor.foto_perfil),
    },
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
  medios: PublicationMedia[];
  texto?: string | null;
  eventoId?: string | null;
}

export async function createPublication(
  datos: CreatePublicationInput,
): Promise<Publication> {
  const respuesta = await apiPost<{ data: { publicacion: ApiPublication } }>(
    "/publications",
    {
      medios: datos.medios,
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
 * Sube una pieza del carrete —foto o video— y devuelve su URL y su tipo.
 *
 * Se sube antes de crear la publicacion, no despues: asi se puede quitar algo
 * del montaje sin haber creado nada, y la publicacion nace ya completa en una
 * sola escritura.
 *
 * **El tipo lo dice el servidor**, no se deduce aqui del nombre del archivo.
 */
export async function uploadPublicationMedia(
  uri: string,
  esVideo: boolean,
): Promise<PublicationMedia> {
  const extension = uri.split(".").pop()?.toLowerCase() ?? (esVideo ? "mp4" : "jpg");
  const tipoMime = esVideo
    ? extension === "mov"
      ? "video/quicktime"
      : "video/mp4"
    : extension === "png"
      ? "image/png"
      : extension === "webp"
        ? "image/webp"
        : "image/jpeg";

  const datos = new FormData();
  datos.append("archivo", {
    uri,
    name: `medio-${Date.now()}.${extension}`,
    type: tipoMime,
  } as unknown as Blob);

  const respuesta = await apiUpload<{
    data: { url: string; tipo: "foto" | "video" };
  }>("/publications/media", datos);

  return {
    tipo: respuesta.data.tipo,
    url: resolveMediaUrl(respuesta.data.url),
  };
}
