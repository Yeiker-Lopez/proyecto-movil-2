<?php

namespace Database\Seeders;

use App\Models\Event;
use App\Models\Review;
use App\Models\User;
use Illuminate\Database\Seeder;

class ReviewSeeder extends Seeder
{
    public function run(): void
    {
        $luis = User::query()->where('email', 'luis@email.com')->firstOrFail();
        $ana = User::query()->where('email', 'ana@email.com')->firstOrFail();
        $pedro = User::query()->where('email', 'pedro@email.com')->firstOrFail();

        $salsa = Event::query()->where('titulo', 'Noche de Salsa en el Malecón')->firstOrFail();
        $maraton = Event::query()->where('titulo', 'Maratón Costero 5K')->firstOrFail();
        $ceviche = Event::query()->where('titulo', 'Festival del Ceviche')->firstOrFail();

        $reviews = [
            [
                'usuario_id' => $luis->id,
                'evento_id' => $salsa->id,
                'calificacion' => 5,
                'comentario' => 'Excelente ambiente y muy buena organización. Volvería sin duda.',
            ],
            [
                'usuario_id' => $ana->id,
                'evento_id' => $salsa->id,
                'calificacion' => 4,
                'comentario' => 'Muy divertido, solo faltó un poco más de espacio para bailar.',
            ],
            [
                'usuario_id' => $pedro->id,
                'evento_id' => $maraton->id,
                'calificacion' => 5,
                'comentario' => 'Ruta espectacular junto al mar. Bien señalizado todo el recorrido.',
            ],
            [
                'usuario_id' => $luis->id,
                'evento_id' => $ceviche->id,
                'calificacion' => 4,
                'comentario' => 'Gran variedad de ceviches. Las filas eran un poco largas.',
            ],
            [
                'usuario_id' => $pedro->id,
                'evento_id' => $ceviche->id,
                'calificacion' => 3,
                'comentario' => 'Buena experiencia en general, pero el sonido estaba muy alto.',
            ],
        ];

        foreach ($reviews as $review) {
            Review::query()->updateOrCreate(
                [
                    'usuario_id' => $review['usuario_id'],
                    'evento_id' => $review['evento_id'],
                ],
                $review,
            );
        }
    }
}
