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

        $entradasVendidas = $this->entradas_vendidas_sum ?? $this->entradasVendidas();
        $disponibles = max(0, (int) $this->capacidad - (int) $entradasVendidas);

        $promedio = $this->promedio_calificacion_avg ?? $this->reviews()->avg('calificacion');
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
            'total_resenas' => (int) ($this->reviews_count ?? $this->reviews()->count()),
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
