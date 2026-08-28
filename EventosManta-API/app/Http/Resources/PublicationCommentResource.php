<?php

namespace App\Http\Resources;

use App\Models\PublicationComment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Un comentario.
 *
 * Del autor solo sale el nombre: ni correo ni celular. Un comentario es
 * publico y lo lee cualquiera, con cuenta o sin ella.
 *
 * @mixin PublicationComment
 */
class PublicationCommentResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $yo = $request->user();

        return [
            'id' => (string) $this->id,
            'texto' => $this->texto,
            'creado' => $this->created_at?->toIso8601String(),
            'autor' => [
                'id' => (string) $this->usuario_id,
                'nombre' => $this->usuario?->nombre ?? 'Usuario',
            ],
            // Para saber a cual pintarle el boton de borrar sin adivinar.
            'es_mio' => $yo !== null && $yo->id === $this->usuario_id,
        ];
    }
}
