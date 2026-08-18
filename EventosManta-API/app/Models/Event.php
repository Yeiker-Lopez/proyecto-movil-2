<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Event extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'titulo',
        'descripcion',
        'categoria',
        'fecha',
        'hora_inicio',
        'hora_fin',
        'ciudad',
        'direccion',
        'latitud',
        'longitud',
        'precio',
        'capacidad',
        'imagen_url',
        'imagenes_extra',
        'destacado',
        'organizador_id',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'fecha' => 'date',
            'precio' => 'decimal:2',
            'latitud' => 'decimal:8',
            'longitud' => 'decimal:8',
            'imagenes_extra' => 'array',
            'destacado' => 'boolean',
        ];
    }

    public function organizador(): BelongsTo
    {
        return $this->belongsTo(User::class, 'organizador_id');
    }

    public function tickets(): HasMany
    {
        return $this->hasMany(Ticket::class, 'evento_id');
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class, 'evento_id');
    }

    public function favorites(): HasMany
    {
        return $this->hasMany(Favorite::class, 'evento_id');
    }

    /**
     * Total de entradas vendidas (suma de cantidades).
     */
    public function entradasVendidas(): int
    {
        return (int) $this->tickets()->sum('cantidad');
    }

    /**
     * Entradas disponibles = capacidad - vendidas.
     */
    protected function disponibles(): Attribute
    {
        return Attribute::get(function (): int {
            return max(0, $this->capacidad - $this->entradasVendidas());
        });
    }

    /**
     * Promedio de calificaciones del evento.
     */
    public function promedioCalificacion(): ?float
    {
        $promedio = $this->reviews()->avg('calificacion');

        return $promedio !== null ? round((float) $promedio, 1) : null;
    }

    public function haFinalizado(): bool
    {
        $horaFin = is_string($this->hora_fin)
            ? $this->hora_fin
            : $this->hora_fin->format('H:i:s');

        $finEvento = Carbon::parse($this->fecha->toDateString().' '.$horaFin);

        return now()->greaterThan($finEvento);
    }
}
