import { apiPost } from "@/src/services/api-client";
import { mapApiEventToEventItem, type ApiEvent } from "@/src/services/api-mappers";
import type { EventItem } from "@/src/types";

/** Un turno de la conversacion, tal y como lo entiende la API. */
export interface AiMessage {
  rol: "usuario" | "asistente";
  texto: string;
}

export interface AiReply {
  texto: string;
  /** Eventos reales que el asistente consulto para responder. */
  eventos: EventItem[];
}

interface AiResponse {
  data: {
    respuesta: string;
    eventos: ApiEvent[];
  };
}

/**
 * Cuantos turnos se envian al servidor.
 *
 * La conversacion entera se reenvia en cada peticion —asi funciona la API— de
 * modo que sin este limite el coste y la latencia crecen sin parar en un chat
 * largo. Se conservan los ultimos turnos, que son los que dan contexto.
 */
const MAX_TURNOS = 12;

/**
 * Envia la conversacion al asistente y devuelve su respuesta.
 *
 * La clave de la API no viaja nunca por aqui: vive en el backend. El movil
 * solo manda texto y recibe texto mas los eventos que se consultaron.
 */
export async function askAssistant(historial: AiMessage[]): Promise<AiReply> {
  const recientes = historial.slice(-MAX_TURNOS);

  const response = await apiPost<AiResponse>("/ai/chat", {
    mensajes: recientes,
  });

  return {
    texto: response.data.respuesta,
    eventos: (response.data.eventos ?? []).map(mapApiEventToEventItem),
  };
}
