<?php

namespace App\Http\Resources;

use App\Models\Review;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Review */
class ReviewResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {

        return [
            'id' => $this->id,
            'usuario_id' => $this->usuario_id,
            'evento_id' => $this->evento_id,
            'calificacion' => (int) $this->calificacion,
            'comentario' => $this->comentario,
            'created_at' => $this->created_at?->toIso8601String(),
            'usuario' => $this->whenLoaded('usuario', fn () => [
                'id' => $this->usuario?->id,
                'nombre' => $this->usuario?->nombre,
                'foto_perfil' => $this->usuario?->foto_perfil,
            ]),
        ];

    }
}
