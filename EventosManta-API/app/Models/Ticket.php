<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class Ticket extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'usuario_id',
        'evento_id',
        'codigo_unico',
        'titular',
        'zona',
        'cantidad',
        'precio_pagado',
        'total_pagado',
        'escaneado',
        'escaneado_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'precio_pagado' => 'decimal:2',
            'total_pagado' => 'decimal:2',
            'escaneado' => 'boolean',
            'escaneado_at' => 'datetime',
        ];
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class, 'usuario_id');
    }

    public function evento(): BelongsTo
    {
        return $this->belongsTo(Event::class, 'evento_id');
    }

    /**
     * Genera código único: EVT-{evento_id}-{8 chars}.
     */
    public static function generarCodigoUnico(int $eventoId): string
    {
        do {
            $codigo = sprintf('EVT-%d-%s', $eventoId, strtoupper(Str::random(8)));
        } while (self::query()->where('codigo_unico', $codigo)->exists());

        return $codigo;
    }
}
