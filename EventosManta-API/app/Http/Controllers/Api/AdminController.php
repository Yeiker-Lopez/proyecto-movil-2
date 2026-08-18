<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\Event;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

/**
 * Panel de moderacion del administrador.
 *
 * Todas las rutas de este controlador van tras `role:admin`.
 */
class AdminController extends Controller
{
    /** Solicitudes de organizador a la espera de revision. */
    public function solicitudes(Request $request): JsonResponse
    {
        $estado = $request->string('estado')->value() ?: User::ESTADO_PENDIENTE;

        $solicitudes = User::query()
            ->where('role', User::ROLE_ORGANIZADOR)
            ->where('estado_organizador', $estado)
            ->orderBy('created_at')
            ->paginate(min(max($request->integer('per_page', 15), 1), 50));

        return ApiResponse::success([
            'solicitudes' => UserResource::collection($solicitudes->items()),
            'pagination' => [
                'current_page' => $solicitudes->currentPage(),
                'last_page' => $solicitudes->lastPage(),
                'per_page' => $solicitudes->perPage(),
                'total' => $solicitudes->total(),
            ],
        ]);
    }

    /** Detalle de una solicitud, con las fotos del local en URL absoluta. */
    public function verSolicitud(User $usuario): JsonResponse
    {
        if (! $usuario->isOrganizador()) {
            return ApiResponse::error('Ese usuario no es un organizador.', status: 404);
        }

        $fotos = array_map(
            fn (string $ruta) => Storage::disk('public')->url($ruta),
            $usuario->fotos_local ?? [],
        );

        return ApiResponse::success([
            'solicitud' => new UserResource($usuario),
            'fotos_local' => $fotos,
        ]);
    }

    /** Habilita al organizador para publicar. */
    public function aprobar(Request $request, User $usuario): JsonResponse
    {
        if (! $usuario->isOrganizador()) {
            return ApiResponse::error('Ese usuario no es un organizador.', status: 422);
        }

        $usuario->update([
            'estado_organizador' => User::ESTADO_APROBADO,
            'motivo_rechazo' => null,
            'revisado_at' => now(),
            'revisado_por' => $request->user()->id,
        ]);

        return ApiResponse::success(
            ['solicitud' => new UserResource($usuario->fresh())],
            'Organizador aprobado. Ya puede publicar eventos.',
        );
    }

    /** Rechaza la solicitud. El motivo se le muestra al usuario. */
    public function rechazar(Request $request, User $usuario): JsonResponse
    {
        $validado = $request->validate([
            'motivo' => ['required', 'string', 'min:10', 'max:500'],
        ], [
            'motivo.required' => 'Explica por qué se rechaza la solicitud.',
            'motivo.min' => 'El motivo debe tener al menos 10 caracteres.',
        ]);

        if (! $usuario->isOrganizador()) {
            return ApiResponse::error('Ese usuario no es un organizador.', status: 422);
        }

        $usuario->update([
            'estado_organizador' => User::ESTADO_RECHAZADO,
            'motivo_rechazo' => $validado['motivo'],
            'revisado_at' => now(),
            'revisado_por' => $request->user()->id,
        ]);

        return ApiResponse::success(
            ['solicitud' => new UserResource($usuario->fresh())],
            'Solicitud rechazada.',
        );
    }

    /** Retira un evento que incumple las normas. */
    public function eliminarEvento(Event $event): JsonResponse
    {
        $event->delete();

        return ApiResponse::success(message: 'Evento eliminado.');
    }

    /** Resumen para la portada del panel. */
    public function resumen(): JsonResponse
    {
        return ApiResponse::success([
            'solicitudes_pendientes' => User::query()->pendientesDeRevision()->count(),
            'organizadores_aprobados' => User::query()
                ->where('estado_organizador', User::ESTADO_APROBADO)->count(),
            'total_usuarios' => User::query()->count(),
            'total_eventos' => Event::query()->count(),
        ]);
    }
}
