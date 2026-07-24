<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ReviewRequest;
use App\Http\Resources\ReviewResource;
use App\Models\Event;
use App\Models\Review;
use App\Models\Ticket;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    /**
     * Reseñas públicas de un evento con promedio general.
     */
    public function index(Event $event): JsonResponse
    {
        $reviews = $event->reviews()
            ->with('usuario:id,nombre')
            ->latest()
            ->get();

        $promedio = $reviews->avg('calificacion');

        return ApiResponse::success([
            'evento' => [
                'id' => $event->id,
                'titulo' => $event->titulo,
            ],
            'promedio_calificacion' => $promedio !== null ? round((float) $promedio, 1) : null,
            'total_resenas' => $reviews->count(),
            'reviews' => ReviewResource::collection($reviews),
        ]);
    }

    /**
     * Publicar reseña de un evento (solo clientes con entrada comprada).
     */
    public function store(ReviewRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isCliente()) {
            return ApiResponse::error('Solo los clientes pueden dejar reseñas.', status: 403);
        }

        $eventoId = (int) $request->integer('evento_id');
        $evento = Event::query()->findOrFail($eventoId);

        if (! $evento->haFinalizado()) {
            return ApiResponse::error(
                'Solo puedes reseñar eventos que ya hayan finalizado.',
                status: 422,
            );
        }

        $tieneEntrada = Ticket::query()
            ->where('usuario_id', $user->id)
            ->where('evento_id', $eventoId)
            ->exists();

        if (! $tieneEntrada) {
            return ApiResponse::error(
                'Debes haber asistido al evento (tener una entrada comprada) para dejar una reseña.',
                status: 422,
            );
        }

        $yaReseno = Review::query()
            ->where('usuario_id', $user->id)
            ->where('evento_id', $eventoId)
            ->exists();

        if ($yaReseno) {
            return ApiResponse::error('Ya dejaste una reseña para este evento.', status: 422);
        }

        $review = Review::query()->create([
            'usuario_id' => $user->id,
            'evento_id' => $eventoId,
            'calificacion' => (int) $request->integer('calificacion'),
            'comentario' => $request->string('comentario')->trim()->value() ?: null,
        ]);

        $review->load('usuario:id,nombre');

        return ApiResponse::success([
            'review' => new ReviewResource($review),
        ], 'Reseña publicada correctamente.', 201);
    }
}
