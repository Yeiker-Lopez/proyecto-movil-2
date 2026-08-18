<?php

namespace Database\Seeders;

use App\Models\Event;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

/**
 * Eventos de relleno para probar las listas de la aplicacion.
 *
 * No entra en DatabaseSeeder a proposito: son datos de prueba, no el juego de
 * datos base. Se ejecuta a mano con
 * `php artisan db:seed --class=DemoEventSeeder`.
 *
 * Las fechas son relativas a hoy y no fijas como en EventSeeder, cuyos eventos
 * quedaron todos en el pasado al avanzar el calendario: de diez eventos solo
 * uno seguia siendo futuro, y GET /events filtra por fecha >= hoy.
 *
 * Genera 60 eventos, por encima de los 15 por pagina que devuelve la API, para
 * que la paginacion y la virtualizacion de las listas se puedan comprobar de
 * verdad.
 */
class DemoEventSeeder extends Seeder
{
    /** Actividades por categoria, para que titulo y categoria sean coherentes. */
    private const ACTIVIDADES = [
        'Música' => ['Concierto de Rock', 'Noche de Salsa', 'Festival Electrónico', 'Serenata Costeña'],
        'Arte' => ['Exposición Fotográfica', 'Muestra de Muralismo', 'Taller de Cerámica'],
        'Deporte' => ['Torneo de Fútbol Playa', 'Carrera Nocturna 10K', 'Campeonato de Surf'],
        'Gastronomía' => ['Feria del Marisco', 'Ruta del Encebollado', 'Cata de Café Manabita'],
        'Educación' => ['Seminario de Robótica', 'Curso de Fotografía', 'Charla de Finanzas'],
        'Fiesta' => ['Fiesta de Fin de Mes', 'Carnaval Costero', 'Verbena Popular'],
        'Teatro' => ['Obra: El Pescador', 'Noche de Improvisación', 'Monólogos de Manta'],
        'Familia' => ['Tarde de Juegos', 'Cine al Aire Libre', 'Feria Infantil'],
        'Negocios' => ['Rueda de Negocios', 'Foro de Emprendimiento', 'Networking Costero'],
        'Comunidad' => ['Minga de Limpieza', 'Feria de Barrio', 'Encuentro Vecinal'],
        'Voluntariado' => ['Limpieza de Playas', 'Donación de Alimentos', 'Reforestación Urbana'],
    ];

    /** @var list<array{0:string,1:float,2:float}> */
    private const LUGARES = [
        ['Malecón Escénico', -0.94960, -80.72970],
        ['Playa de Tarqui', -0.97800, -80.68300],
        ['Parque Central', -0.96212, -80.71289],
        ['Universidad Laica', -0.96700, -80.70800],
        ['Centro Cultural', -0.95300, -80.72400],
        ['Plaza Cívica', -0.96100, -80.71300],
        ['Coliseo Municipal', -0.95700, -80.71800],
        ['Playa Murciélago', -0.94300, -80.73500],
    ];

    private const IMAGENES = [
        'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1452626038306-9f5fbb703223?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1551218808-94e220e084d2?auto=format&fit=crop&w=900&q=80',
    ];

    private const TOTAL = 60;

    public function run(): void
    {
        $organizadores = User::query()
            ->whereIn('email', [
                'org1@eventosmanta.com',
                'org2@eventosmanta.com',
                'organizador@eventosmanta.com',
            ])
            ->orderBy('id')
            ->get();

        if ($organizadores->isEmpty()) {
            $this->command->error('No hay organizadores. Ejecuta UserSeeder primero.');

            return;
        }

        $hoy = Carbon::today();
        $categorias = array_keys(self::ACTIVIDADES);
        $creados = 0;

        foreach ($this->desplazamientos() as $i => $dias) {
            $categoria = $categorias[$i % count($categorias)];
            $actividades = self::ACTIVIDADES[$categoria];
            $lugar = self::LUGARES[$i % count(self::LUGARES)];

            // La edicion evita titulos repetidos al dar mas vueltas que
            // actividades hay, y mantiene la clave de updateOrCreate estable.
            $edicion = intdiv($i, count($categorias) * count($actividades)) + 1;
            $titulo = $actividades[intdiv($i, count($categorias)) % count($actividades)]
                .' · Edición '.$edicion;

            $horaInicio = 8 + ($i % 12);
            $precio = $i % 3 === 0 ? 0 : ($i % 7) * 2.5 + 5;

            $datos = [
                'titulo' => $titulo,
                'descripcion' => 'Evento de prueba en Manta para validar listados, filtros y paginacion. '
                    .'Categoria '.$categoria.' en '.$lugar[0].'.',
                'categoria' => $categoria,
                'fecha' => $hoy->copy()->addDays($dias)->toDateString(),
                'hora_inicio' => sprintf('%02d:00:00', $horaInicio),
                'hora_fin' => sprintf('%02d:00:00', min($horaInicio + 3, 23)),
                'ciudad' => 'Manta',
                'direccion' => $lugar[0],
                'latitud' => $lugar[1],
                'longitud' => $lugar[2],
                'precio' => $precio,
                'capacidad' => 50 + ($i % 10) * 25,
                'imagen_url' => self::IMAGENES[$i % count(self::IMAGENES)],
                'destacado' => $i % 7 === 0,
                'organizador_id' => $organizadores[$i % $organizadores->count()]->id,
            ];

            Event::query()->updateOrCreate(
                [
                    'titulo' => $datos['titulo'],
                    'fecha' => $datos['fecha'],
                    'organizador_id' => $datos['organizador_id'],
                ],
                $datos,
            );

            $creados++;
        }

        $this->command->info("Sembrados {$creados} eventos futuros de prueba.");
    }

    /**
     * Dias a sumar a hoy para cada evento.
     *
     * Concentra unos pocos en hoy y en los proximos seis dias para que los
     * filtros «Hoy» y «Esta semana» devuelvan algo, y reparte el resto hasta
     * los noventa dias.
     *
     * @return list<int>
     */
    private function desplazamientos(): array
    {
        $dias = [0, 0, 0];

        for ($i = 1; $i <= 6; $i++) {
            $dias[] = $i;
        }

        $restantes = self::TOTAL - count($dias);

        for ($i = 0; $i < $restantes; $i++) {
            $dias[] = 7 + intdiv($i * 83, $restantes);
        }

        return $dias;
    }
}
