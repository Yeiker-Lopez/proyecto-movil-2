<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\Review;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class RegistroYResenasTest extends TestCase
{
    use RefreshDatabase;

    /** @return array<string, mixed> */
    private function datosComunes(string $email, string $cedula): array
    {
        return [
            'nombre' => 'Persona Prueba',
            'email' => $email,
            'password' => 'clave12345',
            'password_confirmation' => 'clave12345',
            'cedula' => $cedula,
            'celular' => '0991234567',
            'fecha_nacimiento' => '1998-05-14',
            'ciudad' => 'Manta',
            'acepta_terminos' => true,
        ];
    }

    public function test_el_registro_de_cliente_crea_una_cuenta_sin_estado_de_organizador(): void
    {
        $respuesta = $this->postJson('/api/register', [
            ...$this->datosComunes('nueva.cliente@test.com', '1312345678'),
            'perfil' => 'cliente',
        ]);

        $respuesta->assertCreated()
            ->assertJsonPath('data.user.role', User::ROLE_CLIENTE)
            ->assertJsonPath('data.user.estado_organizador', null)
            ->assertJsonPath('data.user.puede_publicar', false);
    }

    public function test_el_organizador_nace_pendiente_y_necesita_fotos_del_local(): void
    {
        Storage::fake('public');

        // Sin fotos no se acepta la solicitud.
        $this->postJson('/api/register', [
            ...$this->datosComunes('sin.fotos@test.com', '1311111111'),
            'perfil' => 'organizador',
            'nombre_local' => 'Bar Prueba',
            'tipo_eventos' => 'Conciertos',
            'ruc' => '1311111111001',
            'direccion_local' => 'Malecon de Manta, local 12',
        ])->assertStatus(422)->assertJsonValidationErrors('fotos_local');

        // Con fotos, la cuenta se crea pero queda pendiente de revision.
        $respuesta = $this->post('/api/register', [
            ...$this->datosComunes('con.fotos@test.com', '1322222222'),
            'perfil' => 'organizador',
            'nombre_local' => 'Bar Prueba',
            'tipo_eventos' => 'Conciertos',
            'ruc' => '1311111111001',
            'direccion_local' => 'Malecon de Manta, local 12',
            'fotos_local' => [UploadedFile::fake()->image('local.jpg')],
        ], ['Accept' => 'application/json']);

        $respuesta->assertCreated()
            ->assertJsonPath('data.user.role', User::ROLE_ORGANIZADOR)
            ->assertJsonPath('data.user.estado_organizador', User::ESTADO_PENDIENTE)
            ->assertJsonPath('data.user.puede_publicar', false);
    }

    public function test_la_cedula_no_se_expone_entera(): void
    {
        $respuesta = $this->postJson('/api/register', [
            ...$this->datosComunes('cedula@test.com', '1312345678'),
            'perfil' => 'cliente',
        ]);

        $cedula = $respuesta->json('data.user.cedula');

        $this->assertNotSame('1312345678', $cedula);
        $this->assertStringContainsString('*', (string) $cedula);
    }

    public function test_el_administrador_aprueba_a_un_organizador_pendiente(): void
    {
        $admin = User::query()->create([
            'nombre' => 'Admin',
            'email' => 'admin.aprueba@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_ADMIN,
        ]);

        $pendiente = User::query()->create([
            'nombre' => 'Pendiente',
            'email' => 'pendiente.aprueba@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_ORGANIZADOR,
            'estado_organizador' => User::ESTADO_PENDIENTE,
        ]);

        $this->actingAs($admin)
            ->postJson("/api/admin/solicitudes/{$pendiente->id}/aprobar")
            ->assertOk()
            ->assertJsonPath('data.solicitud.estado_organizador', User::ESTADO_APROBADO);

        $this->assertTrue($pendiente->fresh()->puedePublicar());
    }

    public function test_el_rechazo_exige_un_motivo(): void
    {
        $admin = User::query()->create([
            'nombre' => 'Admin',
            'email' => 'admin.rechaza@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_ADMIN,
        ]);

        $pendiente = User::query()->create([
            'nombre' => 'Pendiente',
            'email' => 'pendiente.rechaza@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_ORGANIZADOR,
            'estado_organizador' => User::ESTADO_PENDIENTE,
        ]);

        $this->actingAs($admin)
            ->postJson("/api/admin/solicitudes/{$pendiente->id}/rechazar", [])
            ->assertStatus(422);

        $this->actingAs($admin)
            ->postJson("/api/admin/solicitudes/{$pendiente->id}/rechazar", [
                'motivo' => 'Las fotografías no corresponden a un local real.',
            ])
            ->assertOk();

        $this->assertSame(User::ESTADO_RECHAZADO, $pendiente->fresh()->estado_organizador);
    }

    public function test_no_se_puede_resenar_sin_haber_comprado_una_entrada(): void
    {
        $organizador = User::query()->create([
            'nombre' => 'Org',
            'email' => 'org.resena@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_ORGANIZADOR,
            'estado_organizador' => User::ESTADO_APROBADO,
        ]);

        $evento = Event::query()->create([
            'titulo' => 'Evento pasado',
            'descripcion' => 'Descripcion suficientemente larga para pasar la validacion.',
            'categoria' => 'Música',
            'fecha' => now()->subDays(2)->toDateString(),
            'hora_inicio' => '19:00:00',
            'hora_fin' => '23:00:00',
            'ciudad' => 'Manta',
            'direccion' => 'Malecón',
            'precio' => 10,
            'capacidad' => 20,
            'organizador_id' => $organizador->id,
        ]);

        $cliente = User::query()->create([
            'nombre' => 'Sin entrada',
            'email' => 'sin.entrada@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_CLIENTE,
        ]);

        $this->actingAs($cliente)
            ->postJson('/api/reviews', [
                'evento_id' => $evento->id,
                'calificacion' => 5,
            ])
            ->assertStatus(422);

        $this->assertSame(0, Review::query()->count());
    }

    public function test_se_puede_resenar_solo_con_estrellas_sin_comentario(): void
    {
        $organizador = User::query()->create([
            'nombre' => 'Org',
            'email' => 'org.estrellas@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_ORGANIZADOR,
            'estado_organizador' => User::ESTADO_APROBADO,
        ]);

        $evento = Event::query()->create([
            'titulo' => 'Evento finalizado',
            'descripcion' => 'Descripcion suficientemente larga para pasar la validacion.',
            'categoria' => 'Música',
            'fecha' => now()->subDays(2)->toDateString(),
            'hora_inicio' => '19:00:00',
            'hora_fin' => '23:00:00',
            'ciudad' => 'Manta',
            'direccion' => 'Malecón',
            'precio' => 10,
            'capacidad' => 20,
            'organizador_id' => $organizador->id,
        ]);

        $cliente = User::query()->create([
            'nombre' => 'Con entrada',
            'email' => 'con.entrada@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_CLIENTE,
        ]);

        Ticket::query()->create([
            'usuario_id' => $cliente->id,
            'evento_id' => $evento->id,
            'codigo_unico' => 'EVT-RESENA-01',
            'titular' => 'Con entrada',
            'zona' => 'General',
            'cantidad' => 1,
            'precio_pagado' => 10,
            'total_pagado' => 10,
        ]);

        // El comentario es opcional en la API: el movil lo exigia y por eso no
        // se podia valorar un evento solo con estrellas.
        $this->actingAs($cliente)
            ->postJson('/api/reviews', [
                'evento_id' => $evento->id,
                'calificacion' => 4,
            ])
            ->assertCreated();

        $this->assertSame(1, Review::query()->count());
    }

    public function test_no_se_puede_registrar_un_menor_de_edad(): void
    {
        $ayerCumplio17 = now()->subYears(17)->toDateString();

        $this->postJson('/api/register', [
            ...$this->datosComunes('menor@test.com', '1355555555'),
            'perfil' => 'cliente',
            'fecha_nacimiento' => $ayerCumplio17,
        ])->assertStatus(422)->assertJsonValidationErrors('fecha_nacimiento');

        // Justo en el limite: quien cumple 18 hoy si puede registrarse.
        $this->postJson('/api/register', [
            ...$this->datosComunes('justo18@test.com', '1366666666'),
            'perfil' => 'cliente',
            'fecha_nacimiento' => now()->subYears(18)->toDateString(),
        ])->assertCreated();
    }

    public function test_el_organizador_necesita_un_ruc_valido(): void
    {
        Storage::fake('public');

        $this->postJson('/api/register', [
            ...$this->datosComunes('ruc.malo@test.com', '1377777777'),
            'perfil' => 'organizador',
            'nombre_local' => 'Bar Prueba',
            'tipo_eventos' => 'Conciertos',
            // Un RUC ecuatoriano son 13 digitos y termina en 001.
            'ruc' => '1377777777',
            'direccion_local' => 'Malecon de Manta, local 12',
            'fotos_local' => [UploadedFile::fake()->image('local.jpg')],
        ])->assertStatus(422)->assertJsonValidationErrors('ruc');
    }
}
