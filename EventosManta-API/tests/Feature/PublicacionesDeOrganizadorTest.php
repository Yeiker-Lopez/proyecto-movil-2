<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\Publication;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Muro del organizador: publicaciones y comentarios.
 *
 * Lo que hay que dejar clavado aqui es quien puede escribir. Leer lo puede
 * hacer cualquiera; publicar, solo un organizador aprobado y solo enlazando
 * eventos suyos; comentar, cualquiera con sesion; y borrar un comentario, su
 * autor o el dueno del muro.
 */
class PublicacionesDeOrganizadorTest extends TestCase
{
    use RefreshDatabase;

    private function organizador(
        string $email = 'serenata@test.com',
        string $estado = User::ESTADO_APROBADO,
    ): User {
        return User::query()->create([
            'nombre' => 'Serenata Producciones',
            'email' => $email,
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

    private function evento(User $organizador, int $diasDesdeHoy = 3): Event
    {
        return Event::query()->create([
            'titulo' => 'Noche de bomba',
            'descripcion' => 'Descripcion suficientemente larga para pasar la validacion.',
            'categoria' => 'Música',
            'fecha' => now()->addDays($diasDesdeHoy)->toDateString(),
            'hora_inicio' => '19:00:00',
            'hora_fin' => '23:00:00',
            'ciudad' => 'Manta',
            'direccion' => 'Concha Acústica',
            'precio' => 12,
            'capacidad' => 100,
            'organizador_id' => $organizador->id,
        ]);
    }

    private function publicacion(User $organizador, ?Event $evento = null): Publication
    {
        return Publication::query()->create([
            'organizador_id' => $organizador->id,
            'evento_id' => $evento?->id,
            'texto' => 'Así quedó la Concha Acústica anoche.',
            'medios' => [
                ['tipo' => 'foto', 'url' => 'https://cdn.test/1.jpg'],
                ['tipo' => 'video', 'url' => 'https://cdn.test/2.mp4'],
            ],
        ]);
    }

    public function test_cualquiera_puede_ver_el_muro_sin_sesion(): void
    {
        $organizador = $this->organizador();
        $this->publicacion($organizador);

        $this->getJson("/api/organizers/{$organizador->id}/publications")
            ->assertOk()
            ->assertJsonCount(1, 'data.publicaciones')
            ->assertJsonPath('data.publicaciones.0.medios.1.tipo', 'video')
            ->assertJsonPath('data.publicaciones.0.medios.1.url', 'https://cdn.test/2.mp4')
            ->assertJsonPath('data.publicaciones.0.total_comentarios', 0);
    }

    public function test_el_muro_de_un_organizador_no_aprobado_no_existe(): void
    {
        $pendiente = $this->organizador('pendiente@test.com', User::ESTADO_PENDIENTE);

        $this->getJson("/api/organizers/{$pendiente->id}/publications")
            ->assertNotFound();
    }

    public function test_una_publicacion_de_un_evento_futuro_se_marca_como_proxima(): void
    {
        $organizador = $this->organizador();
        $publicacion = $this->publicacion($organizador, $this->evento($organizador, 5));

        $this->getJson("/api/publications/{$publicacion->id}")
            ->assertOk()
            ->assertJsonPath('data.publicacion.evento.proximo', true)
            ->assertJsonPath('data.publicacion.evento.precio', 12);
    }

    public function test_una_publicacion_de_un_evento_pasado_no_se_marca_como_proxima(): void
    {
        $organizador = $this->organizador();
        $publicacion = $this->publicacion($organizador, $this->evento($organizador, -5));

        $this->getJson("/api/publications/{$publicacion->id}")
            ->assertOk()
            ->assertJsonPath('data.publicacion.evento.proximo', false);
    }

    public function test_un_cliente_no_puede_publicar(): void
    {
        $this->actingAs($this->cliente())
            ->postJson('/api/publications', [
                'medios' => [['tipo' => 'foto', 'url' => 'https://cdn.test/1.jpg']],
            ])
            ->assertForbidden();
    }

    public function test_un_organizador_aprobado_publica_fotos_y_videos_mezclados(): void
    {
        $organizador = $this->organizador();

        $this->actingAs($organizador)
            ->postJson('/api/publications', [
                'texto' => 'Fotos del sábado.',
                'medios' => [
                    ['tipo' => 'foto', 'url' => 'https://cdn.test/a.jpg'],
                    ['tipo' => 'video', 'url' => 'https://cdn.test/b.mp4'],
                    ['tipo' => 'foto', 'url' => 'https://cdn.test/c.jpg'],
                ],
            ])
            ->assertCreated()
            ->assertJsonCount(3, 'data.publicacion.medios')
            ->assertJsonPath('data.publicacion.medios.1.tipo', 'video');

        $this->assertDatabaseCount('publicaciones', 1);
    }

    public function test_una_publicacion_necesita_al_menos_un_medio(): void
    {
        $this->actingAs($this->organizador())
            ->postJson('/api/publications', ['texto' => 'Sin nada'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('medios');
    }

    public function test_un_medio_de_tipo_inventado_se_rechaza(): void
    {
        $this->actingAs($this->organizador())
            ->postJson('/api/publications', [
                'medios' => [['tipo' => 'gif', 'url' => 'https://cdn.test/a.gif']],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('medios.0.tipo');
    }

    public function test_no_se_puede_enlazar_el_evento_de_otro_organizador(): void
    {
        $mio = $this->organizador();
        $ajeno = $this->organizador('otro@test.com');
        $suEvento = $this->evento($ajeno);

        $this->actingAs($mio)
            ->postJson('/api/publications', [
                'medios' => [['tipo' => 'foto', 'url' => 'https://cdn.test/a.jpg']],
                'evento_id' => $suEvento->id,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('evento_id');
    }

    public function test_un_usuario_con_sesion_puede_comentar(): void
    {
        $organizador = $this->organizador();
        $publicacion = $this->publicacion($organizador);

        $this->actingAs($this->cliente())
            ->postJson("/api/publications/{$publicacion->id}/comments", [
                'texto' => '¡Qué buena noche!',
            ])
            ->assertCreated()
            ->assertJsonPath('data.comentario.autor.nombre', 'Cliente')
            ->assertJsonPath('data.comentario.es_mio', true);
    }

    public function test_comentar_exige_sesion(): void
    {
        $publicacion = $this->publicacion($this->organizador());

        $this->postJson("/api/publications/{$publicacion->id}/comments", [
            'texto' => 'Hola',
        ])->assertUnauthorized();
    }

    public function test_el_dueno_del_muro_puede_borrar_un_comentario_ajeno(): void
    {
        $organizador = $this->organizador();
        $publicacion = $this->publicacion($organizador);

        $comentario = $publicacion->comentarios()->create([
            'usuario_id' => $this->cliente()->id,
            'texto' => 'Comentario fuera de lugar',
        ]);

        $this->actingAs($organizador)
            ->deleteJson("/api/publication-comments/{$comentario->id}")
            ->assertOk();

        $this->assertDatabaseCount('publicacion_comentarios', 0);
    }

    public function test_un_tercero_no_puede_borrar_el_comentario_de_otro(): void
    {
        $publicacion = $this->publicacion($this->organizador());

        $comentario = $publicacion->comentarios()->create([
            'usuario_id' => $this->cliente()->id,
            'texto' => 'Mío',
        ]);

        $this->actingAs($this->cliente('entrometido@test.com'))
            ->deleteJson("/api/publication-comments/{$comentario->id}")
            ->assertForbidden();

        $this->assertDatabaseCount('publicacion_comentarios', 1);
    }

    public function test_borrar_la_publicacion_se_lleva_sus_comentarios(): void
    {
        $organizador = $this->organizador();
        $publicacion = $this->publicacion($organizador);

        $publicacion->comentarios()->create([
            'usuario_id' => $this->cliente()->id,
            'texto' => 'Uno',
        ]);

        $this->actingAs($organizador)
            ->deleteJson("/api/publications/{$publicacion->id}")
            ->assertOk();

        $this->assertDatabaseCount('publicaciones', 0);
        $this->assertDatabaseCount('publicacion_comentarios', 0);
    }

    public function test_el_muro_no_filtra_el_correo_de_quien_comenta(): void
    {
        $organizador = $this->organizador();
        $publicacion = $this->publicacion($organizador);

        $publicacion->comentarios()->create([
            'usuario_id' => $this->cliente('privado@test.com')->id,
            'texto' => 'Hola',
        ]);

        $crudo = $this->getJson("/api/publications/{$publicacion->id}/comments")
            ->assertOk()
            ->getContent();

        $this->assertStringNotContainsString('privado@test.com', $crudo);
    }
}
