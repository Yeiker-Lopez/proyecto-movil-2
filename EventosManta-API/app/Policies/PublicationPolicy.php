<?php

namespace App\Policies;

use App\Models\Publication;
use App\Models\User;

/**
 * Quien puede tocar una publicacion.
 *
 * Leerlas no pasa por aqui: son publicas, como la pagina que las contiene.
 */
class PublicationPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin() ? true : null;
    }

    public function delete(User $user, Publication $publicacion): bool
    {
        return $publicacion->organizador_id === $user->id;
    }
}
