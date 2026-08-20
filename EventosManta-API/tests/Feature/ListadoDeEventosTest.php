<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\Review;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ListadoDeEventosTest extends TestCase
{
    use RefreshDatabase;

    private User $organizador;

    protected function setUp(): void
    {
        parent::setUp();

        $this->organizador = User::query()->create([
            'nombre' => 'Organizador Listado',
            'email' => 'org.listado@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_ORGANIZADOR,
            'estado_organizador' => User::ESTADO_APROBADO,
        ]);
    }

    private function crearEvento(string $fecha, string $titulo, float $precio = 10): Event
    {
        return Event::query()->create([
            'titulo' => $titulo,
            'descripcion' => 'Descripcion suficientemente larga para pasar la validacion.',
            'categoria' => 'Música',
            'fecha' => $fecha,
            'hora_inicio' => '19:00:00',
            'hora_fin' => '23:00:00',
            'ciudad' => 'Manta',
            'direccion' => 'Malecón',
            'precio' => $precio,
            'capacidad' => 100,
            'organizador_id' => $this->organizador->id,
        ]);
    }

    public function test_el_listado_ordena_por_proximidad_y_no_por_fecha_de_creacion(): void
    {
        // Se crean al reves de como deben salir: el mas lejano primero.
        $this->crearEvento(now()->addDays(30)->toDateString(), 'Lejano');
        $this->crearEvento(now()->addDays(2)->toDateString(), 'Proximo');

        $respuesta = $this->getJson('/api/events');

        $respuesta->assertOk()
            ->assertJsonPath('data.events.0.titulo', 'Proximo')
            ->assertJsonPath('data.events.1.titulo', 'Lejano');
    }

    public function test_el_listado_publico_oculta_los_eventos_ya_celebrados(): void
    {
        $this->crearEvento(now()->subDays(5)->toDateString(), 'Pasado');
        $this->crearEvento(now()->addDays(5)->toDateString(), 'Futuro');

        $this->getJson('/api/events')
            ->assertJsonPath('data.pagination.total', 1)
            ->assertJsonPath('data.events.0.titulo', 'Futuro');

        // Salvo que se pidan expresamente.
        $this->getJson('/api/events?incluir_pasados=1')
            ->assertJsonPath('data.pagination.total', 2);
    }

    public function test_per_page_se_acota_entre_1_y_50(): void
    {
        $this->crearEvento(now()->addDays(1)->toDateString(), 'Uno');

        $this->getJson('/api/events?per_page=999')
            ->assertJsonPath('data.pagination.per_page', 50);

        $this->getJson('/api/events?per_page=0')
            ->assertJsonPath('data.pagination.per_page', 1);
    }

    public function test_los_filtros_se_resuelven_en_el_servidor(): void
    {
        $this->crearEvento(now()->addDays(3)->toDateString(), 'Concierto de Jazz', precio: 20);
        $this->crearEvento(now()->addDays(4)->toDateString(), 'Feria gratuita', precio: 0);

        $this->getJson('/api/events?q=jazz')
            ->assertJsonPath('data.pagination.total', 1)
            ->assertJsonPath('data.events.0.titulo', 'Concierto de Jazz');

        $this->getJson('/api/events?precio=gratis')
            ->assertJsonPath('data.pagination.total', 1)
            ->assertJsonPath('data.events.0.titulo', 'Feria gratuita');
    }

    public function test_events_mine_incluye_los_eventos_pasados_del_organizador(): void
    {
        $this->crearEvento(now()->subDays(10)->toDateString(), 'Ya celebrado');
        $this->crearEvento(now()->addDays(10)->toDateString(), 'Por celebrar');

        // El listado publico solo ve el futuro...
        $this->getJson('/api/events')->assertJsonPath('data.pagination.total', 1);

        // ...pero su autor ve los dos, con el proximo primero.
        $this->actingAs($this->organizador)
            ->getJson('/api/events/mine')
            ->assertOk()
            ->assertJsonPath('data.pagination.total', 2)
            ->assertJsonPath('data.events.0.titulo', 'Por celebrar')
            ->assertJsonPath('data.events.1.titulo', 'Ya celebrado');
    }

    public function test_events_mine_no_muestra_eventos_de_otros_organizadores(): void
    {
        $this->crearEvento(now()->addDays(5)->toDateString(), 'Mio');

        $otro = User::query()->create([
            'nombre' => 'Otro',
            'email' => 'otro.listado@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_ORGANIZADOR,
            'estado_organizador' => User::ESTADO_APROBADO,
        ]);

        $this->actingAs($otro)
            ->getJson('/api/events/mine')
            ->assertOk()
            ->assertJsonPath('data.pagination.total', 0);
    }

    public function test_las_estadisticas_del_organizador_cuadran(): void
    {
        $evento = $this->crearEvento(now()->addDays(5)->toDateString(), 'Con ventas', precio: 15);
        $this->crearEvento(now()->subDays(5)->toDateString(), 'Pasado sin ventas');

        $cliente = User::query()->create([
            'nombre' => 'Comprador',
            'email' => 'comprador@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_CLIENTE,
        ]);

        Ticket::query()->create([
            'usuario_id' => $cliente->id,
            'evento_id' => $evento->id,
            'codigo_unico' => 'EVT-STATS-01',
            'titular' => 'Comprador',
            'zona' => 'General',
            'cantidad' => 3,
            'precio_pagado' => 15,
            'total_pagado' => 45,
        ]);

        $this->actingAs($this->organizador)
            ->getJson('/api/organizer/stats')
            ->assertOk()
            ->assertJsonPath('data.stats.total_eventos', 2)
            ->assertJsonPath('data.stats.eventos_activos', 1)
            ->assertJsonPath('data.stats.entradas_vendidas', 3)
            ->assertJsonPath('data.stats.ingresos', 45);
    }

    public function test_el_orden_por_calificacion_deja_los_eventos_sin_resenas_al_final(): void
    {
        $manana = now()->addDay()->toDateString();
        $flojo = $this->crearEvento($manana, 'Evento flojo');
        $bueno = $this->crearEvento($manana, 'Evento bueno');
        $sinResenas = $this->crearEvento($manana, 'Evento sin resenas');

        $critico = User::query()->create([
            'nombre' => 'Critico',
            'email' => 'critico.orden@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_CLIENTE,
        ]);

        Review::query()->create([
            'usuario_id' => $critico->id,
            'evento_id' => $flojo->id,
            'calificacion' => 2,
            'comentario' => 'No estuvo a la altura de lo prometido.',
        ]);
        Review::query()->create([
            'usuario_id' => $critico->id,
            'evento_id' => $bueno->id,
            'calificacion' => 5,
            'comentario' => 'Una experiencia redonda de principio a fin.',
        ]);

        $respuesta = $this->getJson('/api/events?orden=calificacion')->assertOk();
        $titulos = array_column($respuesta->json('data.events'), 'titulo');

        // Los eventos sin ninguna resena quedan fuera: una seccion titulada
        // «Mejor valorados» que los incluyera seria el catalogo entero, porque
        // en PostgreSQL todos empatan en nulo.
        $this->assertSame([$bueno->titulo, $flojo->titulo], $titulos);
        $this->assertNotContains($sinResenas->titulo, $titulos);
    }

    public function test_el_orden_por_ventas_solo_incluye_eventos_con_entradas_vendidas(): void
    {
        $manana = now()->addDay()->toDateString();
        $vendido = $this->crearEvento($manana, 'Evento con ventas');
        $sinVentas = $this->crearEvento($manana, 'Evento sin ventas');

        $comprador = User::query()->create([
            'nombre' => 'Comprador',
            'email' => 'comprador.orden@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_CLIENTE,
        ]);

        Ticket::query()->create([
            'usuario_id' => $comprador->id,
            'evento_id' => $vendido->id,
            'codigo_unico' => 'EVT-ORDEN-01',
            'titular' => 'Comprador',
            'zona' => 'General',
            'cantidad' => 4,
            'precio_pagado' => 10,
            'total_pagado' => 40,
        ]);

        $respuesta = $this->getJson('/api/events?orden=populares')->assertOk();
        $titulos = array_column($respuesta->json('data.events'), 'titulo');

        $this->assertSame([$vendido->titulo], $titulos);
        $this->assertNotContains($sinVentas->titulo, $titulos);
    }
}
