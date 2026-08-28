<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Perfil publico de un organizador.
 *
 * Deliberadamente **no** reutiliza `UserResource`: aquel expone correo,
 * celular, cedula enmascarada, direccion del local y RUC, que son datos de la
 * cuenta y no del negocio de cara al publico. Cualquiera puede pedir este
 * recurso sin sesion, asi que solo lleva lo que el organizador querria que se
 * viera en su pagina.
 *
 * @mixin User
 */
class PublicOrganizerResource extends JsonResource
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
            'nombre_local' => $this->nombre_local,
            'tipo_eventos' => $this->tipo_eventos,
            'web_o_red' => $this->web_o_red,
            'ciudad' => $this->ciudad,
            'verificado' => $this->puedePublicar(),
            'eventos_publicados' => (int) ($this->eventos_organizados_count ?? 0),
            'seguidores' => (int) ($this->seguidores_count ?? 0),
            /*
             * Fotos del local.
             *
             * Se piden en el registro —al menos una, es obligatorio— y hasta
             * hoy se guardaban sin que ninguna pantalla las mostrara. Aqui si
             * corresponde ensenarlas: son del negocio, no de la persona.
             */
            'fotos_local' => array_values($this->fotos_local ?? []),
            // La galeria personal tambien es publica: esta en su pagina.
            'galeria' => array_values($this->galeria ?? []),
            'total_resenas' => (int) ($this->total_resenas ?? 0),
            'promedio_calificacion' => $this->promedio_calificacion !== null
                ? round((float) $this->promedio_calificacion, 1)
                : null,
            'miembro_desde' => $this->created_at?->toIso8601String(),
            // Solo tiene sentido con sesion: sin ella nadie sigue a nadie.
            'lo_sigo' => (bool) ($this->lo_sigo ?? false),
        ];
    }
}
