<?php

namespace App\Http\Resources;

use App\Models\Publication;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Una publicacion tal y como la ve la aplicacion.
 *
 * Lleva dentro un resumen del evento enlazado —no el evento entero— porque lo
 * unico que la pantalla necesita de el es pintar un boton: cartel, titulo,
 * fecha, precio y si todavia no ha pasado. Devolver el `EventResource`
 * completo arrastraria descripcion, aforo, coordenadas y organizador a cada
 * elemento de una lista de veinte.
 *
 * @mixin Publication
 */
class PublicationResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $evento = $this->whenLoaded('evento');

        return [
            'id' => (string) $this->id,
            'texto' => $this->texto,
            /*
             * Cada pieza lleva su tipo. La pantalla no adivina por la
             * extension: una URL firmada o con parametros deja de terminar en
             * `.mp4` y el reproductor no aparecería.
             */
            'medios' => array_values($this->medios ?? []),
            'creada' => $this->created_at?->toIso8601String(),
            'total_comentarios' => (int) ($this->comentarios_count ?? 0),

            'organizador' => [
                'id' => (string) $this->organizador_id,
                'nombre' => $this->organizador?->nombre_local
                    ?? $this->organizador?->nombre,
                'foto_perfil' => $this->organizador?->foto_perfil,
            ],

            'evento' => $evento && $this->evento !== null ? [
                'id' => (string) $this->evento->id,
                'titulo' => $this->evento->titulo,
                'fecha' => $this->evento->fecha?->toDateString(),
                'precio' => $this->evento->precio !== null
                    ? (float) $this->evento->precio
                    : null,
                'imagen_url' => $this->evento->imagen_url,
                /*
                 * Lo decide el servidor, no el telefono.
                 *
                 * Si lo calculara la aplicacion usaria la fecha del movil, que
                 * el usuario puede tener mal puesta, y ofreceria comprar la
                 * entrada de una fiesta que ya ocurrio.
                 */
                'proximo' => $this->evento->fecha !== null
                    && $this->evento->fecha->startOfDay()
                        ->greaterThanOrEqualTo(now()->startOfDay()),
            ] : null,
        ];
    }
}
