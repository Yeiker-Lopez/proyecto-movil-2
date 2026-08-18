import type { Ticket } from "@/src/types";
import { apiGet, apiPost } from "@/src/services/api-client";

export interface OrganizerStats {
  /** Eventos con fecha de hoy en adelante. */
  activeEvents: number;
  /** Incluye los ya celebrados. */
  totalEvents: number;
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
  /**
   * Codigo tipificado del resultado: `valid`, `used`, `forbidden` o
   * `not_found`. Son las constantes de ScanLog en la API.
   */
  status?: TicketValidationStatus;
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

interface StatsResponse {
  data: {
    stats: {
      total_eventos: number;
      eventos_activos: number;
      entradas_vendidas: number;
      ingresos: number;
    };
  };
}

interface SalesResponse {
  data: {
    ventas: Record<string, { vendidas: number; ingresos: number }>;
  };
}

/**
 * Cifras del organizador, en **una** peticion.
 *
 * Antes se pedian sus eventos y despues los asistentes de cada uno: con diez
 * eventos eran once peticiones para pintar tres numeros. Ahora las resuelve la
 * API con agregados sobre una sola consulta.
 */
export async function getOrganizerStats(): Promise<OrganizerStats> {
  try {
    const response = await apiGet<StatsResponse>("/organizer/stats");
    const stats = response.data.stats;

    return {
      activeEvents: stats.eventos_activos,
      totalEvents: stats.total_eventos,
      ticketsSold: stats.entradas_vendidas,
      revenue: stats.ingresos,
    };
  } catch {
    return { activeEvents: 0, totalEvents: 0, ticketsSold: 0, revenue: 0 };
  }
}

/** Entradas vendidas por evento, tambien en una sola peticion. */
export async function getSalesByEvent(): Promise<Record<string, number>> {
  try {
    const response = await apiGet<SalesResponse>("/organizer/sales");
    const ventas = response.data.ventas;

    return Object.fromEntries(
      Object.entries(ventas).map(([id, v]) => [id, v.vendidas]),
    );
  } catch {
    return {};
  }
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

const MENSAJE_POR_ESTADO: Record<TicketValidationStatus, string> = {
  valid: "Entrada válida. Acceso permitido.",
  used: "Esta entrada ya fue escaneada.",
  forbidden: "Esta entrada no pertenece a tus eventos.",
  not_found: "Código no encontrado.",
};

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

    // El estado lo dice la API en un campo tipificado. Antes se deducia
    // buscando las subcadenas "utilizada" y "no pertenece" en el mensaje, de
    // modo que reformularlo —o corregir una tilde— rompia el escaner sin aviso.
    const status = response.status ?? "not_found";
    const message = apiMessage ?? MENSAJE_POR_ESTADO[status];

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

// `getSoldCountForEvent` se retiro: contaba las entradas en el cliente a
// partir de una peticion de asistentes por evento. Ahora las devuelve
// `getSalesByEvent` en una sola consulta.
