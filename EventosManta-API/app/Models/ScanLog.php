<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ScanLog extends Model
{
    public const UPDATED_AT = null;

    public const STATUS_VALID = 'valid';

    public const STATUS_USED = 'used';

    public const STATUS_NOT_FOUND = 'not_found';

    public const STATUS_FORBIDDEN = 'forbidden';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'organizador_id',
        'codigo_unico',
        'status',
        'message',
        'titular',
        'zona',
        'evento_id',
    ];

    public function organizador(): BelongsTo
    {
        return $this->belongsTo(User::class, 'organizador_id');
    }

    public function evento(): BelongsTo
    {
        return $this->belongsTo(Event::class, 'evento_id');
    }
}
