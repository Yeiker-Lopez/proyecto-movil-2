<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    public const ROLE_CLIENTE = 'cliente';

    public const ROLE_ORGANIZADOR = 'organizador';

    public const ROLE_ADMIN = 'admin';

    /** Estados de verificacion del organizador. */
    public const ESTADO_PENDIENTE = 'pendiente';

    public const ESTADO_APROBADO = 'aprobado';

    public const ESTADO_RECHAZADO = 'rechazado';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'nombre',
        'foto_perfil',
        'galeria',
        'email',
        'password',
        'role',
        'cedula',
        'celular',
        'fecha_nacimiento',
        'ciudad',
        'terminos_aceptados_at',
        'nombre_local',
        'ruc',
        'direccion_local',
        'web_o_red',
        'tipo_eventos',
        'fotos_local',
        'estado_organizador',
        'motivo_rechazo',
        'revisado_at',
        'revisado_por',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'terminos_aceptados_at' => 'datetime',
            'revisado_at' => 'datetime',
            'fotos_local' => 'array',
            'galeria' => 'array',
            'fecha_nacimiento' => 'date',
        ];
    }

    public function isCliente(): bool
    {
        return $this->role === self::ROLE_CLIENTE;
    }

    public function isOrganizador(): bool
    {
        return $this->role === self::ROLE_ORGANIZADOR;
    }

    public function isAdmin(): bool
    {
        return $this->role === self::ROLE_ADMIN;
    }

    /**
     * Si puede publicar eventos y cobrar por ellos.
     *
     * Tener el rol no basta: un organizador recien registrado queda en
     * `pendiente` hasta que un administrador revisa las fotos de su local. El
     * administrador no necesita aprobacion.
     */
    public function puedePublicar(): bool
    {
        if ($this->isAdmin()) {
            return true;
        }

        return $this->isOrganizador()
            && $this->estado_organizador === self::ESTADO_APROBADO;
    }

    /** Organizadores a la espera de revision, para el panel del administrador. */
    public function scopePendientesDeRevision($query)
    {
        return $query->where('role', self::ROLE_ORGANIZADOR)
            ->where('estado_organizador', self::ESTADO_PENDIENTE);
    }

    public function eventosOrganizados(): HasMany
    {
        return $this->hasMany(Event::class, 'organizador_id');
    }

    /**
     * Organizadores a los que sigue esta cuenta.
     *
     * Las dos relaciones apuntan a `users` desde `users`: la misma tabla
     * pivote leida en los dos sentidos.
     */
    public function siguiendo(): BelongsToMany
    {
        return $this->belongsToMany(
            self::class,
            'seguimientos',
            'usuario_id',
            'organizador_id',
        )->withTimestamps();
    }

    /** Cuentas que siguen a este organizador. */
    public function seguidores(): BelongsToMany
    {
        return $this->belongsToMany(
            self::class,
            'seguimientos',
            'organizador_id',
            'usuario_id',
        )->withTimestamps();
    }

    public function tickets(): HasMany
    {
        return $this->hasMany(Ticket::class, 'usuario_id');
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class, 'usuario_id');
    }

    public function favorites(): HasMany
    {
        return $this->hasMany(Favorite::class, 'usuario_id');
    }
}
