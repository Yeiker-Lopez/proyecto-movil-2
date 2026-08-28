<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PublicationComment extends Model
{
    protected $table = 'publicacion_comentarios';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'publicacion_id',
        'usuario_id',
        'texto',
    ];

    public function publicacion(): BelongsTo
    {
        return $this->belongsTo(Publication::class, 'publicacion_id');
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class, 'usuario_id');
    }
}
