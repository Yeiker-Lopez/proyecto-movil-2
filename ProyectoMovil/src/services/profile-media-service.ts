import * as ImagePicker from "expo-image-picker";

import { apiDelete, apiUpload } from "@/src/services/api-client";
import { mapApiUserToAuthUser, type ApiUser } from "@/src/services/api-mappers";
import type { AuthUser } from "@/src/context/auth-context";

interface RespuestaUsuario {
  data: { user: ApiUser };
}

/**
 * El campo se llama `imagen` en las tres subidas de perfil.
 *
 * No se reutiliza `buildImageFormData` porque aquel nombra el archivo como si
 * fuera de un evento; aqui el nombre del archivo acaba en el disco del
 * servidor y conviene que diga de que es.
 */
function formulario(uri: string, prefijo: string): FormData {
  const extension = uri.split(".").pop()?.toLowerCase();
  const tipo =
    extension === "png"
      ? "image/png"
      : extension === "webp"
        ? "image/webp"
        : "image/jpeg";

  const datos = new FormData();
  datos.append("imagen", {
    uri,
    name: `${prefijo}-${Date.now()}.${extension ?? "jpg"}`,
    type: tipo,
  } as unknown as Blob);

  return datos;
}

/**
 * Abre la galeria del telefono y devuelve la foto elegida, ya recortada.
 *
 * El recorte es cuadrado y obligatorio para los avatares: sin el, una foto
 * apaisada entra en un circulo cortada por donde caiga, y casi nunca es por
 * donde esta la cara.
 */
export async function elegirFoto(
  cuadrada: boolean,
): Promise<string | null> {
  const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!permiso.granted) {
    throw new Error("Necesitamos permiso para abrir tu galería.");
  }

  const resultado = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 0.85,
    allowsEditing: cuadrada,
    aspect: cuadrada ? [1, 1] : undefined,
  });

  if (resultado.canceled) {
    return null;
  }

  return resultado.assets[0]?.uri ?? null;
}

// ------------------------------------------------------------ foto de perfil

export async function subirFotoDePerfil(uri: string): Promise<AuthUser> {
  const respuesta = await apiUpload<RespuestaUsuario>(
    "/me/photo",
    formulario(uri, "avatar"),
  );

  return mapApiUserToAuthUser(respuesta.data.user);
}

export async function quitarFotoDePerfil(): Promise<AuthUser> {
  const respuesta = await apiDelete<RespuestaUsuario>("/me/photo");

  return mapApiUserToAuthUser(respuesta.data.user);
}

// ------------------------------------------------------------------ galeria

export async function subirFotoAGaleria(uri: string): Promise<AuthUser> {
  const respuesta = await apiUpload<RespuestaUsuario>(
    "/me/gallery",
    formulario(uri, "galeria"),
  );

  return mapApiUserToAuthUser(respuesta.data.user);
}

export async function quitarFotoDeGaleria(url: string): Promise<AuthUser> {
  const respuesta = await apiDelete<RespuestaUsuario>("/me/gallery", { url });

  return mapApiUserToAuthUser(respuesta.data.user);
}

// ------------------------------------------------------------ fotos del local

export async function subirFotoDeLocal(uri: string): Promise<AuthUser> {
  const respuesta = await apiUpload<RespuestaUsuario>(
    "/me/venue-photos",
    formulario(uri, "local"),
  );

  return mapApiUserToAuthUser(respuesta.data.user);
}

export async function quitarFotoDeLocal(url: string): Promise<AuthUser> {
  const respuesta = await apiDelete<RespuestaUsuario>("/me/venue-photos", {
    url,
  });

  return mapApiUserToAuthUser(respuesta.data.user);
}
