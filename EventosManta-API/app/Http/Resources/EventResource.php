<?php

namespace App\Http\Resources;

use App\Models\Event;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Event */
class EventResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $horaInicio = $this->formatearHora($this->hora_inicio);
        $horaFin = $this->formatearHora($this->hora_fin);
        /*
         * Los agregados se toman **solo** de lo que haya cargado la consulta.
         *
         * Antes habia respaldos que consultaban la base al vuelo
         * (`?? $this->entradasVendidas()`, `?? $this->reviews()->avg(...)`), de
         * modo que un N+1 no se notaba: la respuesta salia bien y el coste
         * quedaba escondido en decenas de consultas. Si quien llama olvida el
         * withSum / withAvg / withCount, ahora el dato sale a cero o nulo y el
         * fallo se ve.
         */
        $entradasVendidas = (int) ($this->entradas_vendidas_sum ?? 0);
        $disponibles = max(0, (int) $this->capacidad - $entradasVendidas);
        $promedio = $this->promedio_calificacion_avg;
        $promedioCalificacion = $promedio !== null ? round((float) $promedio, 1) : null;

        return [
            'id' => $this->id,
            'titulo' => $this->titulo,
            'descripcion' => $this->descripcion,
            'categoria' => $this->categoria,
            'fecha' => $this->fecha?->format('Y-m-d'),
            'hora_inicio' => $horaInicio,
            'hora_fin' => $horaFin,
            'horario' => $horaInicio && $horaFin ? "{$horaInicio} - {$horaFin}" : null,
            'ciudad' => $this->ciudad,
            'direccion' => $this->direccion,
            'latitud' => $this->latitud !== null ? (float) $this->latitud : null,
            'longitud' => $this->longitud !== null ? (float) $this->longitud : null,
            'precio' => (float) $this->precio,
            'capacidad' => (int) $this->capacidad,
            'disponibles' => $disponibles,
            'entradas_vendidas' => (int) $entradasVendidas,
            'promedio_calificacion' => $promedioCalificacion,
            'total_resenas' => (int) ($this->reviews_count ?? 0),
            'imagen_url' => $this->imagen_url,
            'imagenes_extra' => $this->imagenes_extra ?? [],
            'destacado' => (bool) $this->destacado,
            'organizador_id' => $this->organizador_id,
            'organizador' => $this->whenLoaded('organizador', fn () => [
                'id' => $this->organizador?->id,
                'nombre' => $this->organizador?->nombre,
                'email' => $this->organizador?->email,
            ]),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }

    private function formatearHora(mixed $hora): ?string
    {
        if ($hora === null) {
            return null;
        }
        if (is_string($hora)) {
            return substr($hora, 0, 5);
        }

        return $hora->format('H:i');
    }
}
