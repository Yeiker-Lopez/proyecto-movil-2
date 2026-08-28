<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\Review;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Perfil publico de organizador y seguimiento.
 *
 * Lo que de verdad importa comprobar aqui es que el perfil publico **no filtra
 * datos de la cuenta**: cualquiera puede pedirlo sin sesion.
 */
class PerfilPublicoDeOrganizadorTest extends TestCase
{
    use RefreshDatabase;

    private function organizador(string $estado = User::ESTADO_APROBADO): User
    {
        return User::query()->create([
            'nombre' => 'Serenata Producciones',
            'email' => 'serenata@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_ORGANIZADOR,
            'estado_organizador' => $estado,
            'nombre_local' => 'Concha Acústica',
            'tipo_eventos' => 'Conciertos',
            'celular' => '0991234567',
            'cedula' => '1312345678',
        ]);
    }

    private function cliente(string $email = 'cliente@test.com'): User
    {
        return User::query()->create([
            'nombre' => 'Cliente',
            'email' => $email,
            'password' => 'clave12345',
            'role' => User::ROLE_CLIENTE,
        ]);
    }

    private function evento(User $organizador, string $titulo): Event
    {
        return Event::query()->create([
            'titulo' => $titulo,
            'descripcion' => 'Descripcion suficientemente larga para pasar la validacion.',
            'categoria' => 'Música',
            'fecha' => now()->addDays(3)->toDateString(),
            'hora_inicio' => '17:00:00',
            'hora_fin' => '20:00:00',
            'ciudad' => 'Manta',
            'direccion' => 'Concha Acústica',
            'precio' => 0,
            'capacidad' => 100,
            'organizador_id' => $organizador->id,
        ]);
    }

    public function test_el_perfil_publico_no_filtra_datos_de_la_cuenta(): void
    {
        $organizador = $this->organizador();

        $respuesta = $this->getJson("/api/organizers/{$organizador->id}")
            ->assertOk()
            ->assertJsonPath('data.organizador.nombre_local', 'Concha Acústica');

        // Ni con la cedula enmascarada: aqui no pinta nada.
        $crudo = $respuesta->getContent();
        $this->assertStringNotContainsString('serenata@test.com', $crudo);
        $this->assertStringNotContainsString('0991234567', $crudo);
        $this->assertStringNotContainsString('cedula', $crudo);
    }

    public function test_se_ve_sin_sesion_y_cuenta_sus_eventos(): void
    {
        $organizador = $this->organizador();

        Event::query()->create([
            'titulo' => 'Serenata Costeña',
            'descripcion' => 'Descripcion suficientemente larga para pasar la validacion.',
            'categoria' => 'Música',
            'fecha' => now()->addDays(3)->toDateString(),
            'hora_inicio' => '17:00:00',
            'hora_fin' => '20:00:00',
            'ciudad' => 'Manta',
            'direccion' => 'Concha Acústica',
            'precio' => 0,
            'capacidad' => 100,
            'organizador_id' => $organizador->id,
        ]);

        $this->getJson("/api/organizers/{$organizador->id}")
            ->assertOk()
            ->assertJsonPath('data.organizador.eventos_publicados', 1)
            ->assertJsonPath('data.organizador.seguidores', 0)
            ->assertJsonPath('data.organizador.lo_sigo', false);

        $this->getJson("/api/organizers/{$organizador->id}/events")
            ->assertOk()
            ->assertJsonPath('data.eventos.0.titulo', 'Serenata Costeña');
    }

    public function test_un_organizador_sin_aprobar_no_tiene_pagina(): void
    {
        $pendiente = $this->organizador(User::ESTADO_PENDIENTE);

        // 404 y no 403: que exista una solicitud a medias no es asunto de un
        // visitante.
        $this->getJson("/api/organizers/{$pendiente->id}")->assertStatus(404);
    }

    public function test_seguir_y_dejar_de_seguir_actualiza_el_contador(): void
    {
        $organizador = $this->organizador();
        $cliente = $this->cliente();

        $this->actingAs($cliente)
            ->postJson("/api/organizers/{$organizador->id}/follow")
            ->assertOk()
            ->assertJsonPath('data.organizador.seguidores', 1)
            ->assertJsonPath('data.organizador.lo_sigo', true);

        // Seguir dos veces no duplica ni revienta.
        $this->actingAs($cliente)
            ->postJson("/api/organizers/{$organizador->id}/follow")
            ->assertOk()
            ->assertJsonPath('data.organizador.seguidores', 1);

        $this->actingAs($cliente)
            ->getJson('/api/me/following')
            ->assertOk()
            ->assertJsonPath('data.organizadores.0.id', $organizador->id);

        $this->actingAs($cliente)
            ->deleteJson("/api/organizers/{$organizador->id}/follow")
            ->assertOk()
            ->assertJsonPath('data.organizador.seguidores', 0)
            ->assertJsonPath('data.organizador.lo_sigo', false);
    }

    public function test_el_perfil_agrega_las_resenas_de_todos_sus_eventos(): void
    {
        $organizador = $this->organizador();
        $cliente = $this->cliente();

        $uno = $this->evento($organizador, 'Serenata Costeña');
        $dos = $this->evento($organizador, 'Noche de Boleros');

        // Un usuario distinto para la tercera: `reviews` tiene unica
        // (usuario_id, evento_id) y solo se puede opinar una vez por evento.
        $otro = $this->cliente('otro@test.com');

        foreach ([[$uno, 5, $cliente], [$dos, 4, $cliente], [$dos, 3, $otro]] as [$evento, $nota, $autor]) {
            Review::query()->create([
                'usuario_id' => $autor->id,
                'evento_id' => $evento->id,
                'calificacion' => $nota,
                'comentario' => 'Estuvo muy bien.',
            ]);
        }

        // 5, 4 y 3 reparten 4.0 de media entre los dos eventos.
        $this->getJson("/api/organizers/{$organizador->id}")
            ->assertOk()
            ->assertJsonPath('data.organizador.total_resenas', 3)
            // 4 y no 4.0: PHP serializa un float sin decimales como entero, y
            // en JavaScript los dos son el mismo numero.
            ->assertJsonPath('data.organizador.promedio_calificacion', 4);

        $this->getJson("/api/organizers/{$organizador->id}/reviews")
            ->assertOk()
            ->assertJsonCount(3, 'data.resenas');
    }

    public function test_las_fotos_del_local_si_son_publicas(): void
    {
        $organizador = $this->organizador();
        $organizador->update(['fotos_local' => ['local-1.jpg', 'local-2.jpg']]);

        // Son del negocio, no de la persona: aqui si corresponde ensenarlas.
        $this->getJson("/api/organizers/{$organizador->id}")
            ->assertOk()
            ->assertJsonPath('data.organizador.fotos_local.0', 'local-1.jpg')
            ->assertJsonCount(2, 'data.organizador.fotos_local');
    }

    public function test_seguir_exige_sesion_y_nadie_se_sigue_a_si_mismo(): void
    {
        $organizador = $this->organizador();

        $this->postJson("/api/organizers/{$organizador->id}/follow")
            ->assertStatus(401);

        $this->actingAs($organizador)
            ->postJson("/api/organizers/{$organizador->id}/follow")
            ->assertStatus(422);
    }
}
