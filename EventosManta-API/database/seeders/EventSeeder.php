<?php

namespace Database\Seeders;

use App\Models\Event;
use App\Models\User;
use Illuminate\Database\Seeder;

class EventSeeder extends Seeder
{
    public function run(): void
    {
        $org1 = User::query()->where('email', 'org1@eventosmanta.com')->firstOrFail();
        $org2 = User::query()->where('email', 'org2@eventosmanta.com')->firstOrFail();
        $orgDemo = User::query()->where('email', 'organizador@eventosmanta.com')->firstOrFail();

        $eventos = [
            [
                'titulo' => 'Festival de Jazz en la Playa',
                'descripcion' => 'Una noche de jazz, gastronomía y música en vivo frente al mar.',
                'categoria' => 'Música',
                'fecha' => '2026-07-18',
                'hora_inicio' => '19:00:00',
                'hora_fin' => '23:00:00',
                'ciudad' => 'Manta',
                'direccion' => 'Malecón de Manta',
                'latitud' => -0.9496,
                'longitud' => -80.7297,
                'precio' => 12,
                'capacidad' => 300,
                'imagen_url' => 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=900&q=80',
                'destacado' => true,
                'organizador_id' => $org1->id,
            ],
            [
                'titulo' => 'Expo Arte Urbano',
                'descripcion' => 'Exposición de arte urbano, muralismo y talleres creativos.',
                'categoria' => 'Arte',
                'fecha' => '2026-07-22',
                'hora_inicio' => '16:00:00',
                'hora_fin' => '20:00:00',
                'ciudad' => 'Manta',
                'direccion' => 'Centro Cultural',
                'latitud' => -0.953,
                'longitud' => -80.724,
                'precio' => 0,
                'capacidad' => 200,
                'imagen_url' => 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=900&q=80',
                'destacado' => true,
                'organizador_id' => $org2->id,
            ],
            [
                'titulo' => 'Torneo de Beach Volley',
                'descripcion' => 'Competencia abierta para equipos locales y visitantes.',
                'categoria' => 'Deporte',
                'fecha' => '2026-07-25',
                'hora_inicio' => '09:00:00',
                'hora_fin' => '14:00:00',
                'ciudad' => 'Manta',
                'direccion' => 'Playas de Tarqui',
                'latitud' => -0.978,
                'longitud' => -80.683,
                'precio' => 5,
                'capacidad' => 120,
                'imagen_url' => 'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=900&q=80',
                'destacado' => false,
                'organizador_id' => $org1->id,
            ],
            [
                'titulo' => 'Feria Gastronómica Local',
                'descripcion' => 'Degustación de platos típicos y cocina internacional.',
                'categoria' => 'Gastronomía',
                'fecha' => '2026-08-02',
                'hora_inicio' => '12:00:00',
                'hora_fin' => '21:00:00',
                'ciudad' => 'Manta',
                'direccion' => 'Parque Central',
                'latitud' => -0.96212,
                'longitud' => -80.71289,
                'precio' => 3,
                'capacidad' => 250,
                'imagen_url' => 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=900&q=80',
                'destacado' => false,
                'organizador_id' => $org2->id,
            ],
            [
                'titulo' => 'Taller de Emprendimiento',
                'descripcion' => 'Taller para impulsar ideas de negocio y networking.',
                'categoria' => 'Educación',
                'fecha' => '2026-08-10',
                'hora_inicio' => '10:00:00',
                'hora_fin' => '13:00:00',
                'ciudad' => 'Manta',
                'direccion' => 'Universidad Laica',
                'latitud' => -0.967,
                'longitud' => -80.708,
                'precio' => 0,
                'capacidad' => 80,
                'imagen_url' => 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80',
                'destacado' => false,
                'organizador_id' => $orgDemo->id,
            ],
            [
                'titulo' => 'Noche de Salsa en el Malecón',
                'descripcion' => 'Baile, música en vivo y ambiente costero. Evento ya realizado.',
                'categoria' => 'Música',
                'fecha' => '2026-05-20',
                'hora_inicio' => '20:00:00',
                'hora_fin' => '23:30:00',
                'ciudad' => 'Manta',
                'direccion' => 'Malecón Escénico',
                'latitud' => -0.9505,
                'longitud' => -80.7288,
                'precio' => 8,
                'capacidad' => 180,
                'imagen_url' => 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=900&q=80',
                'destacado' => false,
                'organizador_id' => $org1->id,
            ],
            [
                'titulo' => 'Maratón Costero 5K',
                'descripcion' => 'Carrera recreativa por la costa de Manta. Evento finalizado.',
                'categoria' => 'Deporte',
                'fecha' => '2026-04-15',
                'hora_inicio' => '06:30:00',
                'hora_fin' => '10:00:00',
                'ciudad' => 'Manta',
                'direccion' => 'Av. Malecón',
                'latitud' => -0.951,
                'longitud' => -80.731,
                'precio' => 10,
                'capacidad' => 150,
                'imagen_url' => 'https://images.unsplash.com/photo-1452626038306-9f5fbb703223?auto=format&fit=crop&w=900&q=80',
                'destacado' => false,
                'organizador_id' => $org2->id,
            ],
            [
                'titulo' => 'Festival del Ceviche',
                'descripcion' => 'Feria gastronómica con los mejores ceviches de la región.',
                'categoria' => 'Gastronomía',
                'fecha' => '2026-06-01',
                'hora_inicio' => '11:00:00',
                'hora_fin' => '19:00:00',
                'ciudad' => 'Manta',
                'direccion' => 'Plaza Cívica',
                'latitud' => -0.961,
                'longitud' => -80.713,
                'precio' => 0,
                'capacidad' => 100,
                'imagen_url' => 'https://images.unsplash.com/photo-1551218808-94e220e084d2?auto=format&fit=crop&w=900&q=80',
                'destacado' => true,
                'organizador_id' => $orgDemo->id,
            ],
        ];

        foreach ($eventos as $evento) {
            Event::query()->updateOrCreate(
                [
                    'titulo' => $evento['titulo'],
                    'fecha' => $evento['fecha'],
                    'organizador_id' => $evento['organizador_id'],
                ],
                $evento,
            );
        }
    }
}
