<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * Pruebas del asistente.
 *
 * La API de Gemini se falsea: una prueba que llamara de verdad seria lenta,
 * consumiria cuota y fallaria sin conexion. Lo que se comprueba aqui es lo
 * nuestro —que la funcion consulta la base de datos real, que el historial se
 * traduce bien y que un fallo del proveedor no revienta la aplicacion—, no que
 * Google funcione.
 */
class AsistenteDeEventosTest extends TestCase
{
    use RefreshDatabase;

    private User $usuario;

    protected function setUp(): void
    {
        parent::setUp();

        config()->set('services.gemini.key', 'clave-de-prueba');
        config()->set('services.gemini.model', 'gemini-3.5-flash-lite');

        $this->usuario = User::query()->create([
            'nombre' => 'Cliente Asistente',
            'email' => 'cliente.asistente@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_CLIENTE,
        ]);
    }

    private function crearEvento(string $titulo, float $precio, string $categoria = 'Música'): Event
    {
        $organizador = User::query()->firstOrCreate(
            ['email' => 'org.asistente@test.com'],
            [
                'nombre' => 'Organizador Asistente',
                'password' => 'clave12345',
                'role' => User::ROLE_ORGANIZADOR,
                'estado_organizador' => User::ESTADO_APROBADO,
            ],
        );

        return Event::query()->create([
            'titulo' => $titulo,
            'descripcion' => 'Descripcion suficientemente larga para pasar la validacion.',
            'categoria' => $categoria,
            'fecha' => now()->addDays(3)->toDateString(),
            'hora_inicio' => '20:00:00',
            'hora_fin' => '23:00:00',
            'ciudad' => 'Manta',
            'direccion' => 'Malecón Escénico',
            'precio' => $precio,
            'capacidad' => 100,
            'organizador_id' => $organizador->id,
        ]);
    }

    /** Respuesta del modelo pidiendo una busqueda, y luego el texto final. */
    private function falsearConversacion(array $argumentos): void
    {
        $llamada = [
            'steps' => [[
                'type' => 'function_call',
                'name' => 'buscar_eventos',
                'id' => 'llamada-1',
                'arguments' => $argumentos,
            ]],
        ];

        $texto = [
            'steps' => [[
                // `model_output` es lo que emite la API de verdad; la
                // documentacion solo nombra `model_response`, que es el que se
                // usa al enviar historial. Comprobado contra la API real.
                'type' => 'model_output',
                'content' => [['type' => 'text', 'text' => 'Te dejo un par de planes que encajan.']],
            ]],
        ];

        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::sequence()
                ->push($llamada)
                ->push($texto),
        ]);
    }

    public function test_el_asistente_exige_sesion(): void
    {
        $this->postJson('/api/ai/chat', [
            'mensajes' => [['rol' => 'usuario', 'texto' => 'hola']],
        ])->assertStatus(401);
    }

    public function test_sin_clave_configurada_responde_que_no_esta_listo(): void
    {
        config()->set('services.gemini.key', null);

        $this->actingAs($this->usuario)
            ->postJson('/api/ai/chat', [
                'mensajes' => [['rol' => 'usuario', 'texto' => 'hola']],
            ])
            ->assertStatus(503)
            ->assertJsonPath('success', false);
    }

    public function test_la_busqueda_devuelve_eventos_reales_de_la_base_de_datos(): void
    {
        $gratis = $this->crearEvento('Concierto en la playa', 0);
        $this->crearEvento('Cena de gala', 45);

        $this->falsearConversacion(['precio' => 'gratis']);

        $respuesta = $this->actingAs($this->usuario)
            ->postJson('/api/ai/chat', [
                'mensajes' => [['rol' => 'usuario', 'texto' => '¿algo gratis?']],
            ])
            ->assertOk();

        $titulos = array_column($respuesta->json('data.eventos'), 'titulo');

        // Solo el gratuito: el filtro lo aplica la base de datos, no el modelo.
        $this->assertSame([$gratis->titulo], $titulos);
        $this->assertSame('Te dejo un par de planes que encajan.', $respuesta->json('data.respuesta'));
    }

    public function test_el_historial_viaja_traducido_al_formato_de_la_api(): void
    {
        $this->crearEvento('Taller de cerámica', 12, 'Arte');
        $this->falsearConversacion(['categoria' => 'Arte']);

        $this->actingAs($this->usuario)
            ->postJson('/api/ai/chat', [
                'mensajes' => [
                    ['rol' => 'usuario', 'texto' => 'hola'],
                    ['rol' => 'asistente', 'texto' => 'dime qué buscas'],
                    ['rol' => 'usuario', 'texto' => 'algo de arte'],
                ],
            ])
            ->assertOk();

        Http::assertSent(function ($request) {
            $entrada = $request->data()['input'];

            // «usuario» y «asistente» son de la aplicacion; la API espera
            // «user_input» y «model_response».
            return $entrada[0]['type'] === 'user_input'
                && $entrada[1]['type'] === 'model_response'
                && $entrada[2]['content'][0]['text'] === 'algo de arte';
        });
    }

    public function test_si_el_proveedor_falla_la_aplicacion_no_revienta(): void
    {
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response(['error' => 'cuota agotada'], 429),
        ]);

        $this->actingAs($this->usuario)
            ->postJson('/api/ai/chat', [
                'mensajes' => [['rol' => 'usuario', 'texto' => 'hola']],
            ])
            ->assertStatus(503)
            ->assertJsonPath('success', false);
    }
}
