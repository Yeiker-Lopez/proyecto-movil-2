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
        $horaFin = self::formatearHora($this->hora_fin, 'H:i:s');
        $finEvento = Carbon::parse($this->fecha->toDateString().' '.$horaFin);

        return now()->greaterThan($finEvento);
    }

    /**
     * Normaliza una hora que puede llegar como cadena o como objeto de fecha.
     *
     * Segun venga del modelo recien guardado o releido de la base, `hora_inicio` y
     * `hora_fin` son un `string` («20:00:00») o un `CarbonInterface`. Esta distincion
     * estaba resuelta por triplicado —en EventResource, en TicketController y aqui
     * mismo—, y la copia de TicketController repetia ademas el ternario para cada una
     * de las dos horas.
     *
     * @param  string  $formato  'H:i' para mostrar, 'H:i:s' para construir una fecha.
     */
    public static function formatearHora(mixed $hora, string $formato = 'H:i'): ?string
    {
        if ($hora === null) {
            return null;
        }

        if (is_string($hora)) {
            return substr($hora, 0, $formato === 'H:i:s' ? 8 : 5);
        }

        return $hora->format($formato);
    }
}
