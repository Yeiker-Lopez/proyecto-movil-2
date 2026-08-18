<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\TicketRequest;
use App\Http\Requests\ValidateQRRequest;
use App\Http\Resources\TicketResource;
use App\Models\Event;
use App\Models\ScanLog;
use App\Models\Ticket;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TicketController extends Controller
{
    /**
     * Comprar entradas para un evento (solo clientes).
     */
    public function store(TicketRequest $request): JsonResponse
    {

        /** @var User $user */
        $user = $request->user();
        $eventoId = (int) $request->integer('evento_id');
        $cantidad = (int) $request->integer('cantidad');
        $zona = $request->string('zona')->trim()->value() ?: 'General';
        $titular = $request->string('titular')->trim()->value() ?: $user->nombre;
        try {
            $ticket = DB::transaction(function () use ($eventoId, $cantidad, $zona, $titular, $user) {
                $evento = Event::query()->lockForUpdate()->findOrFail($eventoId);
                if ($evento->haFinalizado()) {
                    throw new \RuntimeException('Este evento ya finalizó. No se pueden comprar más entradas.');
                }
                $vendidas = $evento->entradasVendidas();
                $disponibles = max(0, (int) $evento->capacidad - $vendidas);
                if ($disponibles <= 0) {
                    throw new \RuntimeException('Este evento ya no tiene entradas disponibles.');
                }
                if ($cantidad > $disponibles) {
                    throw new \RuntimeException(
                        "Solo quedan {$disponibles} entrada".($disponibles === 1 ? '' : 's').' disponibles.',
                    );
                }
                $precioUnitario = (float) $evento->precio;

                return Ticket::query()->create([
                    'usuario_id' => $user->id,
                    'evento_id' => $evento->id,
                    'codigo_unico' => Ticket::generarCodigoUnico($evento->id),
                    'titular' => $titular,
                    'zona' => $zona,
                    'cantidad' => $cantidad,
                    'precio_pagado' => $precioUnitario,
                    'total_pagado' => round($precioUnitario * $cantidad, 2),
                    'escaneado' => false,
                ]);
            });
        } catch (\RuntimeException $exception) {
            return ApiResponse::error($exception->getMessage(), status: 422);
        }
        $ticket->load([
            'evento.organizador:id,nombre,email',
        ]);

        return ApiResponse::success([
            'ticket' => new TicketResource($ticket),
        ], 'Entrada comprada correctamente.', 201);

    }

    /**
     * Tickets del usuario autenticado con datos del evento.
     */
    public function myTickets(Request $request): JsonResponse
    {

        /** @var User $user */
        $user = $request->user();
        // Los agregados del evento se cargan aqui. Sin ellos, EventResource
        // caia en sus respaldos y lanzaba tres consultas por cada entrada:
        // entradas vendidas, media de resenas y numero de resenas. Un usuario
        // con veinte entradas provocaba mas de sesenta consultas.
        $tickets = $user->tickets()
            ->with([
                'evento' => fn ($query) => $query
                    ->with('organizador:id,nombre,email')
                    ->withSum('tickets as entradas_vendidas_sum', 'cantidad')
                    ->withAvg('reviews as promedio_calificacion_avg', 'calificacion')
                    ->withCount('reviews'),
            ])
            ->latest()
            ->get();

        return ApiResponse::success([
            'tickets' => TicketResource::collection($tickets),
        ]);

    }

    /**
     * Asistentes de un evento (solo su organizador o admin).
     */
    public function attendees(Request $request, Event $event): JsonResponse
    {

        /** @var User $user */
        $user = $request->user();
        if ($user->cannot('viewAttendees', $event)) {
            return ApiResponse::error(
                'No tienes permiso para ver los asistentes de este evento.',
                status: 403,
            );
        }
        $tickets = $event->tickets()
            ->with('usuario:id,nombre,email')
            ->latest()
            ->get();
        $totalEntradas = (int) $tickets->sum('cantidad');
        $escaneadas = (int) $tickets->where('escaneado', true)->sum('cantidad');

        return ApiResponse::success([
            'evento' => [
                'id' => $event->id,
                'titulo' => $event->titulo,
                'fecha' => $event->fecha?->format('Y-m-d'),
            ],
            'resumen' => [
                'total_tickets' => $tickets->count(),
                'total_entradas' => $totalEntradas,
                'entradas_escaneadas' => $escaneadas,
                'entradas_pendientes' => $totalEntradas - $escaneadas,
            ],
            'attendees' => TicketResource::collection($tickets),
        ]);

    }

    /**
     * Validar código QR de una entrada (organizador del evento o admin).
     */
    public function validateQr(ValidateQRRequest $request): JsonResponse
    {

        /** @var User $user */
        $user = $request->user();
        if (! $user->isAdmin() && ! $user->isOrganizador() && ! $user->eventosOrganizados()->exists()) {
            return ApiResponse::error('Solo los organizadores pueden validar entradas.', status: 403);
        }
        $codigo = strtoupper(trim($request->string('codigo_unico')->value()));
        $ticket = Ticket::query()
            ->with(['evento', 'usuario:id,nombre,email'])
            ->where('codigo_unico', $codigo)
            ->first();
        if ($ticket === null) {
            $this->registrarEscaneo($user, $codigo, ScanLog::STATUS_NOT_FOUND, 'Código no encontrado.');

            return $this->respuestaQr(valid: false,
                status: ScanLog::STATUS_NOT_FOUND, message: 'Código no encontrado.');
        }
        if (! $user->isAdmin() && $ticket->evento->organizador_id !== $user->id) {
            $this->registrarEscaneo(
                $user,
                $codigo,
                ScanLog::STATUS_FORBIDDEN,
                'Esta entrada no pertenece a tus eventos.',
                null,
                null,
                $ticket->evento_id,
            );

            return $this->respuestaQr(valid: false,
                status: ScanLog::STATUS_FORBIDDEN, message: 'Esta entrada no pertenece a tus eventos.');
        }
        if ($ticket->escaneado) {
            $this->registrarEscaneo(
                $user,
                $codigo,
                ScanLog::STATUS_USED,
                'Entrada ya utilizada.',
                $ticket->titular,
                $ticket->zona,
                $ticket->evento_id,
            );

            return $this->respuestaQr(
                valid: false,
                status: ScanLog::STATUS_USED,
                message: 'Entrada ya utilizada.',
                data: [
                    'escaneado_at' => $ticket->escaneado_at?->toIso8601String(),
                    'titular' => $ticket->titular,
                    'evento' => [
                        'id' => $ticket->evento->id,
                        'titulo' => $ticket->evento->titulo,
                    ],
                ],
            );
        }
        $ticket = DB::transaction(function () use ($ticket) {
            $bloqueado = Ticket::query()
                ->whereKey($ticket->id)
                ->lockForUpdate()
                ->first();
            if ($bloqueado === null || $bloqueado->escaneado) {
                return null;
            }
            $bloqueado->update([
                'escaneado' => true,
                'escaneado_at' => now(),
            ]);

            return $bloqueado->fresh(['evento', 'usuario:id,nombre,email']);
        });
        if ($ticket === null) {
            $this->registrarEscaneo(
                $user,
                $codigo,
                ScanLog::STATUS_USED,
                'Entrada ya utilizada.',
            );

            return $this->respuestaQr(
                valid: false,
                status: ScanLog::STATUS_USED,
                message: 'Entrada ya utilizada.',
                data: [
                    'escaneado_at' => Ticket::query()
                        ->where('codigo_unico', $codigo)
                        ->value('escaneado_at'),
                ],
            );
        }
        $this->registrarEscaneo(
            $user,
            $codigo,
            ScanLog::STATUS_VALID,
            'Entrada válida. Acceso permitido.',
            $ticket->titular,
            $ticket->zona,
            $ticket->evento_id,
        );

        return $this->respuestaQr(
            valid: true,
            status: ScanLog::STATUS_VALID,
            message: 'Entrada válida. Acceso permitido.',
            data: [
                'codigo_unico' => $ticket->codigo_unico,
                'titular' => $ticket->titular,
                'zona' => $ticket->zona,
                'cantidad' => (int) $ticket->cantidad,
                'escaneado_at' => $ticket->escaneado_at?->toIso8601String(),
                'usuario' => [
                    'id' => $ticket->usuario?->id,
                    'nombre' => $ticket->usuario?->nombre,
                    'email' => $ticket->usuario?->email,
                ],
                'evento' => [
                    'id' => $ticket->evento->id,
                    'titulo' => $ticket->evento->titulo,
                    'fecha' => $ticket->evento->fecha?->format('Y-m-d'),
                    'horario' => $this->formatearHorario($ticket->evento),
                ],
            ],
        );

    }

    /**
     * Respuesta estándar de validación QR (incluye campo valid).

     *

     * @param  array<string, mixed>|null  $data
     */
    private function respuestaQr(bool $valid, string $status, ?string $message = null, ?array $data = null): JsonResponse
    {

        $payload = [
            'success' => true,
            'valid' => $valid,
            'status' => $status,
        ];
        if ($data !== null) {
            $payload['data'] = $data;
        }
        if ($message !== null) {
            $payload['message'] = $message;
        }

        return response()->json($payload, 200);

    }

    private function registrarEscaneo(

        User $organizador,
        string $codigo,
        string $status,
        ?string $message = null,
        ?string $titular = null,
        ?string $zona = null,
        ?int $eventoId = null,

    ): void {

        ScanLog::query()->create([
            'organizador_id' => $organizador->id,
            'codigo_unico' => $codigo,
            'status' => $status,
            'message' => $message,
            'titular' => $titular,
            'zona' => $zona,
            'evento_id' => $eventoId,
        ]);

    }

    private function formatearHorario(Event $evento): ?string
    {

        $inicio = is_string($evento->hora_inicio)
            ? substr($evento->hora_inicio, 0, 5)
            : $evento->hora_inicio?->format('H:i');
        $fin = is_string($evento->hora_fin)
            ? substr($evento->hora_fin, 0, 5)
            : $evento->hora_fin?->format('H:i');
        if ($inicio === null || $fin === null) {
            return null;
        }

        return "{$inicio} - {$fin}";

    }
}
