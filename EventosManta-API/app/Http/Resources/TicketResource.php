<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Ticket */
class TicketResource extends JsonResource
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
            'codigo_unico' => $this->codigo_unico,
            'titular' => $this->titular,
            'zona' => $this->zona,
            'cantidad' => (int) $this->cantidad,
            'precio_pagado' => (float) $this->precio_pagado,
            'total_pagado' => (float) $this->total_pagado,
            'escaneado' => (bool) $this->escaneado,
            'escaneado_at' => $this->escaneado_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'evento' => $this->whenLoaded('evento', fn () => new EventResource($this->evento)),
            'usuario' => $this->whenLoaded('usuario', fn () => [
                'id' => $this->usuario?->id,
                'nombre' => $this->usuario?->nombre,
                'email' => $this->usuario?->email,
            ]),
        ];
    }
}
