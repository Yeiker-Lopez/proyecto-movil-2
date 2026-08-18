<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class UserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nombre' => $this->nombre,
            'email' => $this->email,
            'role' => $this->role,
            'celular' => $this->celular,
            // La cedula no se expone entera: identifica a la persona y no hace
            // falta completa en la app. El administrador la ve enmascarada y
            // suficiente para cotejarla con la foto del documento.
            'cedula' => $this->cedula ? substr($this->cedula, 0, 4).'****'.substr($this->cedula, -2) : null,
            'estado_organizador' => $this->estado_organizador,
            'puede_publicar' => $this->puedePublicar(),
            'motivo_rechazo' => $this->motivo_rechazo,
            'nombre_local' => $this->nombre_local,
            'tipo_eventos' => $this->tipo_eventos,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
