<?php

namespace Database\Seeders;

use App\Models\Event;
use App\Models\Favorite;
use App\Models\User;
use Illuminate\Database\Seeder;

class FavoriteSeeder extends Seeder
{
    public function run(): void
    {
        $clienteDemo = User::query()->where('email', 'cliente@eventosmanta.com')->firstOrFail();
        $luis = User::query()->where('email', 'luis@email.com')->firstOrFail();

        $favoritos = [
            ['usuario' => $clienteDemo, 'evento' => 'Festival de Jazz en la Playa'],
            ['usuario' => $clienteDemo, 'evento' => 'Expo Arte Urbano'],
            ['usuario' => $luis, 'evento' => 'Feria Gastronómica Local'],
            ['usuario' => $luis, 'evento' => 'Torneo de Beach Volley'],
        ];

        foreach ($favoritos as $item) {
            $evento = Event::query()->where('titulo', $item['evento'])->firstOrFail();

            Favorite::query()->updateOrCreate(
                [
                    'usuario_id' => $item['usuario']->id,
                    'evento_id' => $evento->id,
                ],
                [
                    'created_at' => now(),
                ],
            );
        }
    }
}
