<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\EventResource;
use App\Http\Resources\PublicOrganizerResource;
use App\Http\Resources\ReviewResource;
use App\Models\Event;
use App\Models\Review;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Perfil publico de un organizador y su seguimiento.
 *
 * El perfil y sus eventos son publicos: se pueden ver sin cuenta, igual que la
 * ficha de un evento. Seguir exige sesion, porque hay que saber quien sigue.
 */
class PublicOrganizerController extends Controller
{
    private const POR_PAGINA = 12;

    /**
     * Solo se muestran organizadores **aprobados**.
     *
     * Uno pendiente de revision todavia no puede publicar, asi que su perfil
     * estaria vacio; y uno rechazado no deberia tener pagina publica. En los
     * dos casos se responde 404 y no 403: que exista o no la solicitud de
     * alguien es informacion que no le corresponde a un visitante.
     */
    private function aprobadoOFalla(User $organizador): void
    {
        if (! $organizador->puedePublicar()) {
            abort(404);
        }
    }

    /** Cuantos eventos y seguidores tiene, y si quien mira ya lo sigue. */
    private function conAgregados(User $organizador, ?int $miId): User
    {
        $organizador->loadCount([
            'eventosOrganizados',
            'seguidores',
        ]);

        $organizador->lo_sigo = $miId !== null
            && $organizador->seguidores()->where('users.id', $miId)->exists();

        /*
         * Resenas de **todos** sus eventos, en una sola consulta.
         *
         * Recorrer sus eventos preguntando por las resenas de cada uno seria
         * un N+1 de manual: un organizador con doce eventos costaria trece
         * consultas para pintar dos numeros.
         */
        $agregado = Review::query()
            ->whereIn(
                'evento_id',
                Event::query()
                    ->select('id')
                    ->where('organizador_id', $organizador->id),
            )
            ->selectRaw('COUNT(*) as total, AVG(calificacion) as promedio')
            ->first();

        $organizador->total_resenas = (int) ($agregado->total ?? 0);
        $organizador->promedio_calificacion = $agregado->promedio;

        return $organizador;
    }

    public function show(Request $request, User $organizador): JsonResponse
    {
        $this->aprobadoOFalla($organizador);

        return ApiResponse::success([
            'organizador' => new PublicOrganizerResource(
                $this->conAgregados($organizador, $request->user()?->id),
            ),
        ]);
    }

    /** Los eventos que ha publicado, del mas proximo al mas lejano. */
    public function events(Request $request, User $organizador): JsonResponse
    {
        $this->aprobadoOFalla($organizador);

        $eventos = Event::query()
            ->where('organizador_id', $organizador->id)
            ->with('organizador:id,nombre,email')
            ->withSum('tickets as entradas_vendidas_sum', 'cantidad')
            ->withAvg('reviews as promedio_calificacion_avg', 'calificacion')
            ->withCount('reviews')
            ->orderByDesc('fecha')
            ->paginate(self::POR_PAGINA);

        return ApiResponse::success([
            'eventos' => EventResource::collection($eventos->items()),
            'meta' => [
                'pagina' => $eventos->currentPage(),
                'ultima_pagina' => $eventos->lastPage(),
                'total' => $eventos->total(),
            ],
        ]);
    }

    /** Las resenas de todos sus eventos, de la mas reciente a la mas vieja. */
    public function reviews(User $organizador): JsonResponse
    {
        $this->aprobadoOFalla($organizador);

        $resenas = Review::query()
            ->whereIn(
                'evento_id',
                Event::query()
                    ->select('id')
                    ->where('organizador_id', $organizador->id),
            )
            // Sin estos dos `with`, pintar quien escribio cada resena y a que
            // evento pertenece costaria dos consultas por fila.
            ->with(['usuario:id,nombre', 'evento:id,titulo'])
            ->latest()
            ->paginate(self::POR_PAGINA);

        return ApiResponse::success([
            'resenas' => ReviewResource::collection($resenas->items()),
            'meta' => [
                'pagina' => $resenas->currentPage(),
                'ultima_pagina' => $resenas->lastPage(),
                'total' => $resenas->total(),
            ],
        ]);
    }

    public function follow(Request $request, User $organizador): JsonResponse
    {
        $this->aprobadoOFalla($organizador);

        $usuario = $request->user();

        if ($usuario->id === $organizador->id) {
            return ApiResponse::error('No puedes seguirte a ti mismo.', null, 422);
        }

        // `syncWithoutDetaching` en lugar de `attach`: seguir dos veces no
        // debe dar un error de clave duplicada, simplemente no cambia nada.
        $usuario->siguiendo()->syncWithoutDetaching([$organizador->id]);

        return ApiResponse::success([
            'organizador' => new PublicOrganizerResource(
                $this->conAgregados($organizador->fresh(), $usuario->id),
            ),
        ]);
    }

    public function unfollow(Request $request, User $organizador): JsonResponse
    {
        $usuario = $request->user();
        $usuario->siguiendo()->detach($organizador->id);

        return ApiResponse::success([
            'organizador' => new PublicOrganizerResource(
                $this->conAgregados($organizador->fresh(), $usuario->id),
            ),
        ]);
    }

    /** Los organizadores que sigue quien pregunta. */
    public function following(Request $request): JsonResponse
    {
        $usuario = $request->user();

        $organizadores = $usuario->siguiendo()
            ->withCount(['eventosOrganizados', 'seguidores'])
            ->orderBy('nombre')
            ->get()
            ->each(function (User $organizador) {
                // Si esta en la lista, es que lo sigue.
                $organizador->lo_sigo = true;
            });

        return ApiResponse::success([
            'organizadores' => PublicOrganizerResource::collection($organizadores),
        ]);
    }
}
