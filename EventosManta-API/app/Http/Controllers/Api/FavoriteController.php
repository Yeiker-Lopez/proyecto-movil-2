<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\FavoriteRequest;
use App\Http\Resources\EventResource;
use App\Models\Event;
use App\Models\Favorite;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FavoriteController extends Controller
{
    /**
     * Listar eventos favoritos del cliente autenticado.
     */
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isCliente()) {
            return ApiResponse::error('Solo los clientes pueden consultar favoritos.', status: 403);
        }

        $eventos = Event::query()
            ->whereHas('favorites', fn ($query) => $query->where('usuario_id', $user->id))
            ->with('organizador:id,nombre,email')
            ->withSum('tickets as entradas_vendidas_sum', 'cantidad')
            ->withAvg('reviews as promedio_calificacion_avg', 'calificacion')
            ->withCount('reviews')
            ->orderByDesc(
                Favorite::query()
                    ->select('created_at')
                    ->whereColumn('evento_id', 'events.id')
                    ->where('usuario_id', $user->id)
                    ->limit(1),
            )
            ->get();

        return ApiResponse::success([
            'favorites' => EventResource::collection($eventos),
            'total' => $eventos->count(),
        ]);
    }

    /**
     * Agregar un evento a favoritos.
     */
    public function store(FavoriteRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isCliente()) {
            return ApiResponse::error('Solo los clientes pueden agregar favoritos.', status: 403);
        }

        $eventoId = (int) $request->integer('evento_id');

        $existente = Favorite::query()
            ->where('usuario_id', $user->id)
            ->where('evento_id', $eventoId)
            ->exists();

        if ($existente) {
            return ApiResponse::error('Este evento ya está en tus favoritos.', status: 422);
        }

        Favorite::query()->create([
            'usuario_id' => $user->id,
            'evento_id' => $eventoId,
        ]);

        return ApiResponse::success(message: 'Agregado a favoritos.');
    }

    /**
     * Eliminar un evento de favoritos.
     */
    public function destroy(Request $request, int $eventoId): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isCliente()) {
            return ApiResponse::error('Solo los clientes pueden eliminar favoritos.', status: 403);
        }

        $favorito = Favorite::query()
            ->where('usuario_id', $user->id)
            ->where('evento_id', $eventoId)
            ->first();

        if ($favorito === null) {
            return ApiResponse::error('Este evento no está en tus favoritos.', status: 404);
        }

        $favorito->delete();

        return ApiResponse::success(message: 'Eliminado de favoritos.');
    }
}
