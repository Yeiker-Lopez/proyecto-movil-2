<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Support\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Exige que el organizador este aprobado.
 *
 * Va siempre despues de `role:organizador,admin`: aquel comprueba **quien**
 * eres, este comprueba **si ya te validaron**. Se separan a proposito, porque
 * un organizador pendiente si puede hacer todo lo demas (comprar entradas,
 * marcar favoritos, resenar); lo unico que no puede es publicar y cobrar.
 */
class EnsureOrganizerApproved
{
    public function handle(Request $request, Closure $next): Response
    {
        /** @var User|null $user */
        $user = $request->user();

        if ($user === null) {
            return ApiResponse::error('No autenticado. Inicia sesión para continuar.', status: 401);
        }

        if ($user->puedePublicar()) {
            return $next($request);
        }

        $mensaje = match ($user->estado_organizador) {
            User::ESTADO_PENDIENTE => 'Tu cuenta de organizador está pendiente de revisión. '
                .'Te avisaremos en cuanto validemos los datos de tu local.',
            User::ESTADO_RECHAZADO => 'Tu solicitud de organizador fue rechazada. '
                .($user->motivo_rechazo ?? 'Contacta con soporte para más información.'),
            default => 'No tienes permisos para publicar eventos.',
        };

        return ApiResponse::error($mensaje, status: 403);
    }
}
