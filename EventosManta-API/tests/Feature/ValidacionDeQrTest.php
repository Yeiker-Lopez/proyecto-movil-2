<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\ScanLog;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Validacion de entradas por QR.
 *
 * La doble verificacion dentro de la transaccion es, junto al bloqueo de la
 * compra, la pieza mas delicada del proyecto: impide revalidar una entrada ya
 * escaneada aunque lleguen dos escaneos a la vez.
 */
class ValidacionDeQrTest extends TestCase
{
    use RefreshDatabase;

    private User $organizador;

    private Event $evento;

    protected function setUp(): void
    {
        parent::setUp();

        $this->organizador = User::query()->create([
            'nombre' => 'Organizador QR',
            'email' => 'org.qr@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_ORGANIZADOR,
            'estado_organizador' => User::ESTADO_APROBADO,
        ]);

        $this->evento = Event::query()->create([
            'titulo' => 'Evento con QR',
            'descripcion' => 'Descripcion suficientemente larga para pasar la validacion.',
            'categoria' => 'Música',
            'fecha' => now()->addDays(3)->toDateString(),
            'hora_inicio' => '19:00:00',
            'hora_fin' => '23:00:00',
            'ciudad' => 'Manta',
            'direccion' => 'Malecón',
            'precio' => 10,
            'capacidad' => 20,
            'organizador_id' => $this->organizador->id,
        ]);
    }

    private function entrada(string $codigo = 'EVT-TEST-0001'): Ticket
    {
        $cliente = User::query()->firstOrCreate(
            ['email' => 'cliente.qr@test.com'],
            [
                'nombre' => 'Cliente QR',
                'password' => 'clave12345',
                'role' => User::ROLE_CLIENTE,
            ],
        );

        return Ticket::query()->create([
            'usuario_id' => $cliente->id,
            'evento_id' => $this->evento->id,
            'codigo_unico' => $codigo,
            'titular' => 'Cliente QR',
            'zona' => 'General',
            'cantidad' => 1,
            'precio_pagado' => 10,
            'total_pagado' => 10,
            'escaneado' => false,
        ]);
    }

    public function test_una_entrada_valida_devuelve_status_valid(): void
    {
        $entrada = $this->entrada();

        $respuesta = $this->actingAs($this->organizador)
            ->postJson('/api/tickets/validate', ['codigo_unico' => $entrada->codigo_unico]);

        $respuesta->assertOk()
            ->assertJsonPath('valid', true)
            ->assertJsonPath('status', ScanLog::STATUS_VALID);

        $this->assertTrue($entrada->fresh()->escaneado);
    }

    public function test_una_entrada_ya_escaneada_no_se_revalida(): void
    {
        $entrada = $this->entrada();

        $this->actingAs($this->organizador)
            ->postJson('/api/tickets/validate', ['codigo_unico' => $entrada->codigo_unico])
            ->assertJsonPath('valid', true);

        // El segundo escaneo del mismo codigo debe rechazarse.
        $this->actingAs($this->organizador)
            ->postJson('/api/tickets/validate', ['codigo_unico' => $entrada->codigo_unico])
            ->assertOk()
            ->assertJsonPath('valid', false)
            ->assertJsonPath('status', ScanLog::STATUS_USED);
    }

    public function test_un_codigo_inexistente_devuelve_status_not_found(): void
    {
        $this->actingAs($this->organizador)
            ->postJson('/api/tickets/validate', ['codigo_unico' => 'NO-EXISTE-000'])
            ->assertOk()
            ->assertJsonPath('valid', false)
            ->assertJsonPath('status', ScanLog::STATUS_NOT_FOUND);
    }

    public function test_una_entrada_de_otro_organizador_devuelve_status_forbidden(): void
    {
        $entrada = $this->entrada();

        $ajeno = User::query()->create([
            'nombre' => 'Organizador Ajeno',
            'email' => 'ajeno@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_ORGANIZADOR,
            'estado_organizador' => User::ESTADO_APROBADO,
        ]);

        $this->actingAs($ajeno)
            ->postJson('/api/tickets/validate', ['codigo_unico' => $entrada->codigo_unico])
            ->assertOk()
            ->assertJsonPath('valid', false)
            ->assertJsonPath('status', ScanLog::STATUS_FORBIDDEN);

        // Y la entrada sigue sin escanear.
        $this->assertFalse($entrada->fresh()->escaneado);
    }

    public function test_cada_escaneo_queda_registrado_en_el_historial(): void
    {
        $entrada = $this->entrada();

        $this->actingAs($this->organizador)
            ->postJson('/api/tickets/validate', ['codigo_unico' => $entrada->codigo_unico]);
        $this->actingAs($this->organizador)
            ->postJson('/api/tickets/validate', ['codigo_unico' => 'NO-EXISTE-000']);

        $this->assertSame(2, ScanLog::query()->count());
        $this->assertSame(
            [ScanLog::STATUS_VALID, ScanLog::STATUS_NOT_FOUND],
            ScanLog::query()->orderBy('id')->pluck('status')->all(),
        );
    }

    public function test_un_cliente_no_puede_validar_entradas(): void
    {
        $entrada = $this->entrada();

        $cliente = User::query()->create([
            'nombre' => 'Cliente Curioso',
            'email' => 'curioso@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_CLIENTE,
        ]);

        $this->actingAs($cliente)
            ->postJson('/api/tickets/validate', ['codigo_unico' => $entrada->codigo_unico])
            ->assertForbidden();

        $this->assertFalse($entrada->fresh()->escaneado);
    }
}
