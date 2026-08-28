<?php

namespace App\Policies;

use App\Models\PublicationComment;
use App\Models\User;

/**
 * Quien puede borrar un comentario.
 *
 * Dos personas: quien lo escribio y el dueno de la publicacion. Lo segundo no
 * es censura, es moderacion: sin ello un organizador no tendria forma de
 * quitar un insulto de su propia pagina y la unica salida seria borrar la
 * publicacion entera.
 */
class PublicationCommentPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin() ? true : null;
    }

    public function delete(User $user, PublicationComment $comentario): bool
    {
        return $comentario->usuario_id === $user->id
            || $comentario->publicacion?->organizador_id === $user->id;
    }
}
