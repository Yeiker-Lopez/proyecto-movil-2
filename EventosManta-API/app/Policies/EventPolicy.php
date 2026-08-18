<?php

namespace App\Policies;

use App\Models\Event;
use App\Models\User;

/**
 * Quien puede gestionar un evento concreto.
 *
 * El middleware `role` decide quien entra en la zona del organizador; esta
 * politica decide **que eventos** puede tocar. Antes era un metodo privado
 * `autorizarGestionEvento` duplicado palabra por palabra entre EventController
 * e ImageController.
 */
class EventPolicy
{
    /**
     * El administrador pasa por delante de cualquier comprobacion.
     *
     * Devolver null en vez de false deja que sigan evaluandose el resto de
     * metodos para los demas roles.
     */
    public function before(User $user): ?bool
    {
        return $user->isAdmin() ? true : null;
    }

    public function update(User $user, Event $event): bool
    {
        return $event->organizador_id === $user->id;
    }

    public function delete(User $user, Event $event): bool
    {
        return $event->organizador_id === $user->id;
    }

    /** Subir imagenes es gestionar el evento. */
    public function uploadImage(User $user, Event $event): bool
    {
        return $event->organizador_id === $user->id;
    }

    /** Ver los asistentes y sus datos personales. */
    public function viewAttendees(User $user, Event $event): bool
    {
        return $event->organizador_id === $user->id;
    }
}
