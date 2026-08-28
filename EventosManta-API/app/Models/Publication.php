<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Una publicacion del muro de un organizador.
 *
 * @property list<string> $fotos
 */
class Publication extends Model
{
    protected $table = 'publicaciones';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'organizador_id',
        'evento_id',
        'texto',
        'fotos',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'fotos' => 'array',
        ];
    }

    public function organizador(): BelongsTo
    {
        return $this->belongsTo(User::class, 'organizador_id');
    }

    public function evento(): BelongsTo
    {
        return $this->belongsTo(Event::class, 'evento_id');
    }

    public function comentarios(): HasMany
    {
        return $this->hasMany(PublicationComment::class, 'publicacion_id');
    }
}
