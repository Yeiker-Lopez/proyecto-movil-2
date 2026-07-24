<?php

namespace Database\Seeders;

use App\Models\Event;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Database\Seeder;

class TicketSeeder extends Seeder
{
    public function run(): void
    {
        $luis = User::query()->where('email', 'luis@email.com')->firstOrFail();
        $ana = User::query()->where('email', 'ana@email.com')->firstOrFail();
        $pedro = User::query()->where('email', 'pedro@email.com')->firstOrFail();
        $clienteDemo = User::query()->where('email', 'cliente@eventosmanta.com')->firstOrFail();

        $tickets = [
            // Eventos futuros (disponibilidad reducida como en mock)
            ['evento' => 'Festival de Jazz en la Playa', 'usuario' => $luis, 'cantidad' => 2, 'escaneado' => false],
            ['evento' => 'Festival de Jazz en la Playa', 'usuario' => $ana, 'cantidad' => 1, 'escaneado' => false],
            ['evento' => 'Expo Arte Urbano', 'usuario' => $pedro, 'cantidad' => 3, 'escaneado' => false],
            ['evento' => 'Torneo de Beach Volley', 'usuario' => $clienteDemo, 'cantidad' => 2, 'escaneado' => false],
            ['evento' => 'Feria Gastronómica Local', 'usuario' => $luis, 'cantidad' => 4, 'escaneado' => false],
            ['evento' => 'Taller de Emprendimiento', 'usuario' => $ana, 'cantidad' => 1, 'escaneado' => false],

            // Eventos pasados (para reseñas)
            ['evento' => 'Noche de Salsa en el Malecón', 'usuario' => $luis, 'cantidad' => 2, 'escaneado' => true],
            ['evento' => 'Noche de Salsa en el Malecón', 'usuario' => $ana, 'cantidad' => 1, 'escaneado' => true],
            ['evento' => 'Maratón Costero 5K', 'usuario' => $pedro, 'cantidad' => 1, 'escaneado' => true],
            ['evento' => 'Maratón Costero 5K', 'usuario' => $clienteDemo, 'cantidad' => 1, 'escaneado' => false],
            ['evento' => 'Festival del Ceviche', 'usuario' => $luis, 'cantidad' => 2, 'escaneado' => true],
            ['evento' => 'Festival del Ceviche', 'usuario' => $pedro, 'cantidad' => 1, 'escaneado' => true],
        ];

        foreach ($tickets as $item) {
            $evento = Event::query()->where('titulo', $item['evento'])->firstOrFail();
            /** @var User $usuario */
            $usuario = $item['usuario'];
            $cantidad = $item['cantidad'];
            $precio = (float) $evento->precio;
            $total = $precio * $cantidad;

            Ticket::query()->create([
                'usuario_id' => $usuario->id,
                'evento_id' => $evento->id,
                'codigo_unico' => Ticket::generarCodigoUnico($evento->id),
                'titular' => $usuario->nombre,
                'zona' => 'General',
                'cantidad' => $cantidad,
                'precio_pagado' => $precio,
                'total_pagado' => $total,
                'escaneado' => $item['escaneado'],
                'escaneado_at' => $item['escaneado'] ? now()->subDays(3) : null,
            ]);
        }
    }
}
