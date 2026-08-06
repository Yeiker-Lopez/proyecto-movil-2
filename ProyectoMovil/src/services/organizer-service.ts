import { getEventsByOrganizer } from "@/src/services/events-service";
import { getOrganizerTickets } from "@/src/services/tickets-service";
import type { Ticket } from "@/src/types";
import { apiGet, apiPost } from "@/src/services/api-client";

export interface OrganizerStats {
  activeEvents: number;
  ticketsSold: number;
  revenue: number;
}

export interface ScanHistoryItem {
  id: string;
  code: string;
  status: "valid" | "used" | "not_found" | "forbidden";
  message: string;
  holder?: string;
  zone?: string;
  eventTitle?: string;
  scannedAt: string;
}

interface ValidateResponse {
  success: boolean;
  valid: boolean;
  message?: string;
  data?: {
    titular?: string;
    zona?: string;
    codigo_unico?: string;
    cantidad?: number;
    escaneado_at?: string;
    evento?: {
      id?: number;
      titulo?: string;
      fecha?: string;
      horario?: string;
    };
  };
}

interface ScansResponse {
  data: {
    scans: {
      id: number;
      codigo_unico: string;
      status: string;
      message?: string | null;
      titular?: string | null;
      zona?: string | null;
      evento_titulo?: string | null;
      created_at?: string | null;
    }[];
  };
}

export type TicketValidationStatus = "valid" | "used" | "not_found" | "forbidden";

export interface TicketValidationResult {
  status: TicketValidationStatus;
  message: string;
  eventTitle?: string;
  holder?: string;
  zone?: string;
  ticket: Ticket | null;
}

export async function getOrganizerStats(userId: string): Promise<OrganizerStats> {
  const events = await getEventsByOrganizer(userId);
  const tickets = await getOrganizerTickets(userId);

  return {
    activeEvents: events.length,
    ticketsSold: tickets.reduce((sum, ticket) => sum + ticket.quantity, 0),
    revenue: tickets.reduce((sum, ticket) => sum + ticket.total, 0),
  };
}

function mapScanStatus(status: string): ScanHistoryItem["status"] {
  if (status === "valid" || status === "used" || status === "forbidden") {
    return status;
  }

  return "not_found";
}

export async function getScanHistory(): Promise<ScanHistoryItem[]> {
  try {
    const response = await apiGet<ScansResponse>("/scans/recent");

    return response.data.scans.map((scan) => ({
      id: String(scan.id),
      code: scan.codigo_unico,
      status: mapScanStatus(scan.status),
      message: scan.message?.trim() || "Validación registrada.",
      holder: scan.titular ?? undefined,
      zone: scan.zona ?? undefined,
      eventTitle: scan.evento_titulo ?? undefined,
      scannedAt: scan.created_at ?? new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}

function classifyValidationMessage(message?: string): TicketValidationStatus {
  const normalized = message?.toLowerCase() ?? "";

  if (normalized.includes("utilizada")) {
    return "used";
  }

  if (normalized.includes("no pertenece")) {
    return "forbidden";
  }

  return "not_found";
}

export async function validateAndScanTicket(code: string): Promise<TicketValidationResult> {
  const normalized = code.trim().toUpperCase();

  try {
    const response = await apiPost<ValidateResponse>("/tickets/validate", {
      codigo_unico: normalized,
    });

    const eventTitle = response.data?.evento?.titulo;
    const holder = response.data?.titular;
    const zone = response.data?.zona;
    const apiMessage = response.message?.trim();

    if (response.valid) {
      const cantidad = response.data?.cantidad ?? 1;
      const message =
        apiMessage ??
        `Acceso permitido: ${holder ?? "Asistente"} (${cantidad} entrada${cantidad === 1 ? "" : "s"}).`;

      const ticket: Ticket = {
        id: response.data?.codigo_unico ?? normalized,
        userId: "",
        eventId: String(response.data?.evento?.id ?? ""),
        eventTitle: eventTitle ?? "",
        holder: holder ?? "Asistente",
        quantity: cantidad,
        zone: zone ?? "General",
        price: 0,
        total: 0,
        codigo_unico: response.data?.codigo_unico ?? normalized,
        scanned: false,
        createdAt: new Date().toISOString(),
      };

      return {
        status: "valid",
        message,
        eventTitle,
        holder: ticket.holder,
        zone: ticket.zone,
        ticket,
      };
    }

    const status = classifyValidationMessage(apiMessage);
    const message =
      apiMessage ??
      (status === "used"
        ? "Esta entrada ya fue escaneada."
        : status === "forbidden"
          ? "Esta entrada no pertenece a tus eventos."
          : "Código no encontrado.");

    return {
      status,
      message,
      eventTitle,
      holder,
      zone,
      ticket: null,
    };
  } catch {
    return {
      status: "not_found",
      message: "No se pudo validar la entrada. Revisa tu conexión e intenta de nuevo.",
      ticket: null,
    };
  }
}

export function getSoldCountForEvent(
  eventId: string,
  tickets: Ticket[],
): number {
  return tickets
    .filter((ticket) => ticket.eventId === eventId)
    .reduce((sum, ticket) => sum + ticket.quantity, 0);
}
