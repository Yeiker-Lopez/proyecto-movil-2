<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Reglas de negocio de la compra.
 *
 * Se cubre primero lo que ya esta bien resuelto: es lo que mas cuesta
 * recuperar si una refactorizacion lo rompe.
 */
class CompraDeEntradasTest extends TestCase
{
    use RefreshDatabase;

    private function organizador(): User
    {
        return User::query()->create([
            'nombre' => 'Organizador Prueba',
            'email' => 'org.prueba@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_ORGANIZADOR,
            'estado_organizador' => User::ESTADO_APROBADO,
        ]);
    }

    private function cliente(string $email = 'cliente.prueba@test.com'): User
    {
        return User::query()->create([
            'nombre' => 'Cliente Prueba',
            'email' => $email,
            'password' => 'clave12345',
            'role' => User::ROLE_CLIENTE,
        ]);
    }

    private function evento(User $organizador, int $capacidad = 2): Event
    {
        return Event::query()->create([
            'titulo' => 'Evento de prueba',
            'descripcion' => 'Descripcion suficientemente larga para pasar la validacion.',
            'categoria' => 'Música',
            'fecha' => now()->addDays(7)->toDateString(),
            'hora_inicio' => '19:00:00',
            'hora_fin' => '23:00:00',
            'ciudad' => 'Manta',
            'direccion' => 'Malecón',
            'precio' => 10,
            'capacidad' => $capacidad,
            'organizador_id' => $organizador->id,
        ]);
    }

    public function test_la_compra_no_puede_superar_la_capacidad(): void
    {
        $evento = $this->evento($this->organizador(), capacidad: 2);
        $cliente = $this->cliente();

        // Primera compra: agota el aforo.
        $this->actingAs($cliente)
            ->postJson('/api/tickets', [
                'evento_id' => $evento->id,
                'cantidad' => 2,
                'titular' => 'Cliente Prueba',
                'zona' => 'General',
            ])
            ->assertCreated();

        // La segunda no cabe.
        $this->actingAs($cliente)
            ->postJson('/api/tickets', [
                'evento_id' => $evento->id,
                'cantidad' => 1,
                'titular' => 'Cliente Prueba',
                'zona' => 'General',
            ])
            ->assertStatus(422);

        $this->assertSame(2, (int) Ticket::query()->where('evento_id', $evento->id)->sum('cantidad'));
    }

    public function test_no_se_puede_comprar_mas_entradas_de_las_disponibles_en_una_sola_operacion(): void
    {
        $evento = $this->evento($this->organizador(), capacidad: 3);

        $this->actingAs($this->cliente())
            ->postJson('/api/tickets', [
                'evento_id' => $evento->id,
                'cantidad' => 4,
                'titular' => 'Cliente Prueba',
                'zona' => 'General',
            ])
            ->assertStatus(422);

        $this->assertSame(0, Ticket::query()->count());
    }

    public function test_cada_entrada_recibe_un_codigo_unico(): void
    {
        $evento = $this->evento($this->organizador(), capacidad: 10);
        $cliente = $this->cliente();

        $primera = $this->actingAs($cliente)->postJson('/api/tickets', [
            'evento_id' => $evento->id,
            'cantidad' => 1,
            'titular' => 'Cliente Prueba',
            'zona' => 'General',
        ]);
        $segunda = $this->actingAs($cliente)->postJson('/api/tickets', [
            'evento_id' => $evento->id,
            'cantidad' => 1,
            'titular' => 'Cliente Prueba',
            'zona' => 'General',
        ]);

        $this->assertNotSame(
            $primera->json('data.ticket.codigo_unico'),
            $segunda->json('data.ticket.codigo_unico'),
        );
    }

    public function test_un_organizador_tambien_puede_comprar_entradas(): void
    {
        // Comprar es de cualquier usuario autenticado. Los controladores
        // exigian isCliente(), asi que un organizador no podia asistir a un
        // evento ajeno.
        $evento = $this->evento($this->organizador(), capacidad: 5);

        $otroOrganizador = User::query()->create([
            'nombre' => 'Otro Organizador',
            'email' => 'otro.org@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_ORGANIZADOR,
            'estado_organizador' => User::ESTADO_APROBADO,
        ]);

        $this->actingAs($otroOrganizador)
            ->postJson('/api/tickets', [
                'evento_id' => $evento->id,
                'cantidad' => 1,
                'titular' => 'Otro Organizador',
                'zona' => 'General',
            ])
            ->assertCreated();
    }
}
