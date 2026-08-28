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
            'foto_perfil' => $this->foto_perfil,
            'galeria' => array_values($this->galeria ?? []),
            'email' => $this->email,
            'role' => $this->role,
            'celular' => $this->celular,
            // La cedula no se expone entera: identifica a la persona y no hace
            // falta completa en la app. El administrador la ve enmascarada y
            // suficiente para cotejarla con la foto del documento.
            'cedula' => $this->cedula ? substr($this->cedula, 0, 4).'****'.substr($this->cedula, -2) : null,
            'fecha_nacimiento' => $this->fecha_nacimiento?->toDateString(),
            'ciudad' => $this->ciudad,
            'estado_organizador' => $this->estado_organizador,
            'puede_publicar' => $this->puedePublicar(),
            'motivo_rechazo' => $this->motivo_rechazo,
            'nombre_local' => $this->nombre_local,
            'tipo_eventos' => $this->tipo_eventos,
            'direccion_local' => $this->direccion_local,
            /*
             * Las fotos del local, para que su dueno pueda gestionarlas.
             *
             * Se pedian al registrarse y no aparecian en ningun recurso propio,
             * asi que la aplicacion no tenia forma de ensenarle al organizador
             * cuales tenia ni de dejarle cambiarlas.
             */
            'fotos_local' => array_values($this->fotos_local ?? []),
            'web_o_red' => $this->web_o_red,
            // El RUC es un dato fiscal publico de un negocio, pero se enmascara
            // igual que la cedula: los diez primeros digitos son la cedula del
            // titular cuando es persona natural.
            'ruc' => $this->ruc ? substr($this->ruc, 0, 4).'****'.substr($this->ruc, -3) : null,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
