import { apiDelete, apiGet, apiPost } from "@/src/services/api-client";
import type { ApiUser } from "@/src/services/api-mappers";

/** Solicitud de organizador tal como la ve el administrador. */
export interface OrganizerRequest {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  /** Enmascarada por la API: nunca llega entera. */
  maskedId: string | null;
  venueName: string | null;
  eventTypes: string | null;
  status: "pendiente" | "aprobado" | "rechazado";
  rejectionReason: string | null;
  createdAt: string | null;
}

export interface AdminSummary {
  pendingRequests: number;
  approvedOrganizers: number;
  totalUsers: number;
  totalEvents: number;
}

interface SummaryResponse {
  data: {
    solicitudes_pendientes: number;
    organizadores_aprobados: number;
    total_usuarios: number;
    total_eventos: number;
  };
}

interface RequestsResponse {
  data: {
    solicitudes: ApiUser[];
    pagination: { current_page: number; last_page: number; total: number };
  };
}

interface RequestDetailResponse {
  data: {
    solicitud: ApiUser;
    fotos_local: string[];
  };
}

function mapRequest(user: ApiUser): OrganizerRequest {
  return {
    id: String(user.id),
    name: user.nombre,
    email: user.email,
    phone: user.celular ?? null,
    maskedId: user.cedula ?? null,
    venueName: user.nombre_local ?? null,
    eventTypes: user.tipo_eventos ?? null,
    status: (user.estado_organizador ?? "pendiente") as OrganizerRequest["status"],
    rejectionReason: user.motivo_rechazo ?? null,
    createdAt: user.created_at ?? null,
  };
}

export async function getAdminSummary(): Promise<AdminSummary> {
  const response = await apiGet<SummaryResponse>("/admin/resumen");

  return {
    pendingRequests: response.data.solicitudes_pendientes,
    approvedOrganizers: response.data.organizadores_aprobados,
    totalUsers: response.data.total_usuarios,
    totalEvents: response.data.total_eventos,
  };
}

/** `estado` filtra por pendiente, aprobado o rechazado. */
export async function getOrganizerRequests(
  estado: OrganizerRequest["status"] = "pendiente",
): Promise<OrganizerRequest[]> {
  const response = await apiGet<RequestsResponse>(
    `/admin/solicitudes?estado=${estado}`,
  );

  return response.data.solicitudes.map(mapRequest);
}

/** Detalle con las fotografias del local en URL absoluta. */
export async function getOrganizerRequest(
  id: string,
): Promise<{ request: OrganizerRequest; photos: string[] }> {
  const response = await apiGet<RequestDetailResponse>(
    `/admin/solicitudes/${id}`,
  );

  return {
    request: mapRequest(response.data.solicitud),
    photos: response.data.fotos_local,
  };
}

export async function approveOrganizer(id: string): Promise<void> {
  await apiPost(`/admin/solicitudes/${id}/aprobar`);
}

/** El motivo se le muestra al usuario al intentar publicar. */
export async function rejectOrganizer(
  id: string,
  motivo: string,
): Promise<void> {
  await apiPost(`/admin/solicitudes/${id}/rechazar`, { motivo });
}

export async function removeEventAsAdmin(eventId: string): Promise<void> {
  await apiDelete(`/admin/events/${eventId}`);
}
