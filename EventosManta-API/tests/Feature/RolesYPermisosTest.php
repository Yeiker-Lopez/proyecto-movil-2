<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Quien puede hacer que.
 *
 * Cubre las dos capas por separado: `role` decide quien entra y
 * `organizador.aprobado` decide si ya le validaron.
 */
class RolesYPermisosTest extends TestCase
{
    use RefreshDatabase;

    private function usuario(string $rol, ?string $estado = null, string $email = 'u@test.com'): User
    {
        return User::query()->create([
            'nombre' => 'Usuario '.$rol,
            'email' => $email,
            'password' => 'clave12345',
            'role' => $rol,
            'estado_organizador' => $estado,
        ]);
    }

    /** @return array<string, mixed> */
    private function payloadEvento(): array
    {
        return [
            'titulo' => 'Evento nuevo',
            'descripcion' => 'Descripcion suficientemente larga para pasar la validacion.',
            'categoria' => 'Música',
            'fecha' => now()->addDays(10)->toDateString(),
            'hora_inicio' => '19:00',
            'hora_fin' => '23:00',
            'ciudad' => 'Manta',
            'direccion' => 'Malecón',
            'precio' => 10,
            'capacidad' => 50,
        ];
    }

    public function test_un_cliente_no_puede_publicar_eventos(): void
    {
        $cliente = $this->usuario(User::ROLE_CLIENTE, email: 'cli@test.com');

        $this->actingAs($cliente)
            ->postJson('/api/events', $this->payloadEvento())
            ->assertForbidden();

        $this->assertSame(0, Event::query()->count());
    }

    public function test_un_organizador_pendiente_no_puede_publicar_pero_si_comprar(): void
    {
        $pendiente = $this->usuario(
            User::ROLE_ORGANIZADOR,
            User::ESTADO_PENDIENTE,
            'pendiente@test.com',
        );

        $this->actingAs($pendiente)
            ->postJson('/api/events', $this->payloadEvento())
            ->assertForbidden();

        // Lo demas sigue disponible: puede asistir a eventos como cualquiera.
        $this->actingAs($pendiente)->getJson('/api/tickets/my')->assertOk();
        $this->actingAs($pendiente)->getJson('/api/favorites')->assertOk();
    }

    public function test_un_organizador_aprobado_puede_publicar(): void
    {
        $aprobado = $this->usuario(
            User::ROLE_ORGANIZADOR,
            User::ESTADO_APROBADO,
            'aprobado@test.com',
        );

        $this->actingAs($aprobado)
            ->postJson('/api/events', $this->payloadEvento())
            ->assertCreated();

        $this->assertSame(1, Event::query()->count());
    }

    public function test_un_organizador_no_puede_editar_el_evento_de_otro(): void
    {
        $duenyo = $this->usuario(User::ROLE_ORGANIZADOR, User::ESTADO_APROBADO, 'duenyo@test.com');
        $intruso = $this->usuario(User::ROLE_ORGANIZADOR, User::ESTADO_APROBADO, 'intruso@test.com');

        $evento = Event::query()->create([
            ...$this->payloadEvento(),
            'hora_inicio' => '19:00:00',
            'hora_fin' => '23:00:00',
            'organizador_id' => $duenyo->id,
        ]);

        $this->actingAs($intruso)
            ->putJson("/api/events/{$evento->id}", ['titulo' => 'Secuestrado'])
            ->assertForbidden();

        $this->assertSame('Evento nuevo', $evento->fresh()->titulo);
    }

    public function test_solo_el_administrador_entra_al_panel_de_moderacion(): void
    {
        $organizador = $this->usuario(User::ROLE_ORGANIZADOR, User::ESTADO_APROBADO, 'org2@test.com');
        $admin = $this->usuario(User::ROLE_ADMIN, email: 'admin@test.com');

        $this->actingAs($organizador)->getJson('/api/admin/solicitudes')->assertForbidden();
        $this->actingAs($admin)->getJson('/api/admin/solicitudes')->assertOk();
    }

    public function test_una_peticion_sin_sesion_responde_401_y_no_500(): void
    {
        // Sin el callback redirectGuestsTo, Laravel intenta redirigir a la ruta
        // `login`, que no existe en una API, y responde 500.
        $this->postJson('/api/events', $this->payloadEvento())->assertUnauthorized();
        $this->post('/api/events', $this->payloadEvento())->assertUnauthorized();
    }

    public function test_el_sexto_intento_de_login_se_bloquea(): void
    {
        $this->usuario(User::ROLE_CLIENTE, email: 'throttle@test.com');

        for ($intento = 1; $intento <= 5; $intento++) {
            $this->postJson('/api/login', [
                'email' => 'throttle@test.com',
                'password' => 'incorrecta',
            ])->assertUnauthorized();
        }

        $this->postJson('/api/login', [
            'email' => 'throttle@test.com',
            'password' => 'incorrecta',
        ])->assertStatus(429);
    }
}
