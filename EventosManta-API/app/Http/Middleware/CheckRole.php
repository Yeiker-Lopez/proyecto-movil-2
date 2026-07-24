<?php

namespace App\Http\Middleware;

use App\Support\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckRole
{
    /**
     * Verifica que el usuario autenticado tenga uno de los roles permitidos.
     *
     * Uso: middleware('role:cliente') o middleware('role:organizador,admin')
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if ($user === null) {
            return ApiResponse::error('No autenticado. Inicia sesión para continuar.', status: 401);
        }

        if (! in_array($user->role, $roles, true)) {
            return ApiResponse::error('No tienes permisos para realizar esta acción.', status: 403);
        }

        return $next($request);
    }
}
