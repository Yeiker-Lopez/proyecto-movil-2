import type { Ticket } from "@/src/types";
import { getEventsByOrganizer } from "@/src/services/events-service";
import {
  apiGet,
  apiPost,
  getValidationMessage,
} from "@/src/services/api-client";
import {
  mapApiTicketToTicket,
  type ApiTicket,
} from "@/src/services/api-mappers";

interface MyTicketsResponse {
  data: {
    tickets: ApiTicket[];
  };
}

interface TicketResponse {
  data: {
    ticket: ApiTicket;
  };
}

interface AttendeesResponse {
  data: {
    attendees: ApiTicket[];
  };
}

export async function getAllTickets(): Promise<Ticket[]> {
  try {
    const response = await apiGet<MyTicketsResponse>("/tickets/my");
    return response.data.tickets.map(mapApiTicketToTicket);
  } catch {
    return [];
  }
}

export async function getOrganizerTickets(userId: string): Promise<Ticket[]> {
  const events = await getEventsByOrganizer(userId);
  const batches = await Promise.all(
    events.map((event) => getTicketsForEvent(event.id)),
  );
  return batches.flat();
}

export async function getTicketsForUser(userId: string): Promise<Ticket[]> {
  const tickets = await getAllTickets();
  return tickets.filter((ticket) => ticket.userId === userId);
}

export async function getTicketsForEvent(eventId: string): Promise<Ticket[]> {
  try {
    const response = await apiGet<AttendeesResponse>(
      `/events/${eventId}/attendees`,
    );
    return response.data.attendees.map(mapApiTicketToTicket);
  } catch {
    return [];
  }
}

export async function getTicketByCode(code: string): Promise<Ticket | undefined> {
  const normalized = code.trim().toUpperCase();
  const clientTickets = await getAllTickets();
  return clientTickets.find(
    (ticket) => ticket.codigo_unico.toUpperCase() === normalized,
  );
}

export async function createTicket(input: {
  userId: string;
  eventId: string;
  eventTitle: string;
  holder: string;
  quantity: number;
  zone?: string;
  price: number;
  total: number;
  available?: number;
}): Promise<
  { success: true; ticket: Ticket } | { success: false; error: string }
> {
  if (!input.userId?.trim()) {
    return { success: false, error: "Debes iniciar sesión para comprar entradas." };
  }

  if (!input.eventId?.trim()) {
    return { success: false, error: "No se encontró el evento seleccionado." };
  }

  if (!Number.isInteger(input.quantity) || input.quantity < 1) {
    return { success: false, error: "Selecciona al menos 1 entrada." };
  }

  if (input.quantity > 10) {
    return { success: false, error: "Puedes comprar hasta 10 entradas por pedido." };
  }

  try {
    const response = await apiPost<TicketResponse>("/tickets", {
      evento_id: Number(input.eventId),
      cantidad: input.quantity,
      zona: input.zone ?? "General",
      titular: input.holder,
    });

    return {
      success: true,
      ticket: mapApiTicketToTicket(response.data.ticket),
    };
  } catch (error) {
    return {
      success: false,
      error: getValidationMessage(error, "No se pudo completar la compra."),
    };
  }
}

export async function markTicketScanned(code: string): Promise<Ticket | null> {
  const ticket = await getTicketByCode(code);
  if (!ticket) {
    return null;
  }

  return { ...ticket, scanned: true };
}

export type { Ticket };
