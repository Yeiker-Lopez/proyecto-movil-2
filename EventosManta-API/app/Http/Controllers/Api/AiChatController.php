<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\EventResource;
use App\Models\Event;
use App\Support\ApiResponse;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Asistente conversacional para buscar eventos, sobre la API de Gemini.
 *
 * Vive en el servidor y no en el movil por una razon que no es de comodidad:
 * la clave iria dentro del paquete de la aplicacion, y cualquiera puede
 * extraerla de un `.ipa` o un `.apk`. Aqui nunca sale del backend.
 *
 * El modelo no inventa eventos: se le da una funcion que consulta la base de
 * datos real, y solo puede hablar de lo que esa consulta devuelve.
 *
 * Se habla con la API por HTTP y sin SDK. El cliente de Laravel ya trae
 * reintentos, tiempos de espera y respuestas falseables para las pruebas, y un
 * paquete de terceros para tres campos JSON solo anade algo mas que mantener.
 */
class AiChatController extends Controller
{
    private const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';

    /** Cuantos eventos como maximo devuelve una busqueda. */
    private const MAX_RESULTADOS = 8;

    /** Tope de vueltas del bucle de funciones, por si el modelo se enreda. */
    private const MAX_VUELTAS = 4;

    /** Segundos de espera. Una vuelta con busqueda puede pasar de diez. */
    private const ESPERA = 45;

    public function chat(Request $request): JsonResponse
    {
        $datos = $request->validate([
            'mensajes' => ['required', 'array', 'min:1', 'max:30'],
            'mensajes.*.rol' => ['required', 'in:usuario,asistente'],
            'mensajes.*.texto' => ['required', 'string', 'max:2000'],
        ], [
            'mensajes.required' => 'No hay ningún mensaje que enviar.',
            'mensajes.max' => 'La conversación es demasiado larga. Empieza una nueva.',
            'mensajes.*.rol.in' => 'El mensaje tiene un remitente que no se reconoce.',
            'mensajes.*.texto.required' => 'El mensaje no puede ir vacío.',
            'mensajes.*.texto.max' => 'El mensaje es demasiado largo.',
        ]);

        $clave = config('services.gemini.key');

        if (blank($clave)) {
            return ApiResponse::error(
                'El asistente no está configurado todavía. Falta la clave de la API.',
                null,
                503,
            );
        }

        $pasos = $this->convertirHistorial($datos['mensajes']);

        // Los eventos que el modelo consulto durante la conversacion. Se
        // devuelven aparte para que la aplicacion los pinte como tarjetas
        // reales, con su imagen y su precio, en lugar de como texto.
        $encontrados = [];

        for ($vuelta = 0; $vuelta <= self::MAX_VUELTAS; $vuelta++) {
            $respuesta = $this->llamar($clave, $pasos);

            if ($respuesta === null) {
                return ApiResponse::error(
                    'El asistente no está disponible ahora mismo. Intenta de nuevo en un momento.',
                    null,
                    503,
                );
            }

            $llamadas = $this->llamadasAFuncion($respuesta);

            if ($llamadas === []) {
                return ApiResponse::success([
                    'respuesta' => $this->textoDe($respuesta),
                    'eventos' => EventResource::collection(array_values($encontrados)),
                ]);
            }

            // La respuesta del modelo se conserva entera en el historial: sin
            // ella, la siguiente peticion no sabria a que llamada corresponde
            // cada resultado.
            foreach ($respuesta['steps'] ?? [] as $paso) {
                $pasos[] = $paso;
            }

            foreach ($llamadas as $llamada) {
                $eventos = $this->buscarEventos($llamada['arguments'] ?? []);

                foreach ($eventos as $evento) {
                    $encontrados[$evento->id] = $evento;
                }

                $pasos[] = [
                    'type' => 'function_result',
                    'name' => $llamada['name'],
                    'call_id' => $llamada['id'] ?? null,
                    'result' => [
                        ['type' => 'text', 'text' => $this->resumirParaElModelo($eventos)],
                    ],
                ];
            }
        }

        // Se agotaron las vueltas sin una respuesta en texto. Es raro, pero
        // mejor decirlo que devolver una cadena vacia.
        Log::warning('El asistente agotó las vueltas de función sin responder.');

        return ApiResponse::error(
            'No pude terminar la búsqueda. Prueba a preguntarlo de otra forma.',
            null,
            503,
        );
    }

    /**
     * Una llamada a la API. Devuelve el cuerpo decodificado o `null` si fallo.
     *
     * @param  array<int, mixed>  $pasos
     * @return array<string, mixed>|null
     */
    private function llamar(string $clave, array $pasos): ?array
    {
        try {
            $respuesta = Http::withHeaders(['x-goog-api-key' => $clave])
                ->timeout(self::ESPERA)
                ->acceptJson()
                ->post(self::ENDPOINT, [
                    'model' => config('services.gemini.model'),
                    // Sin estado: el historial viaja entero en cada peticion.
                    // Guardarlo en Google ataria la conversacion a su servicio
                    // y aqui no hace falta, porque el movil ya lo conserva.
                    'store' => false,
                    'system_instruction' => $this->instrucciones(),
                    'input' => $pasos,
                    'tools' => [$this->herramientaBuscar()],
                    'generation_config' => [
                        'temperature' => 0.4,
                        'max_output_tokens' => 1024,
                    ],
                ]);
        } catch (ConnectionException $e) {
            Log::error('No se pudo contactar con Gemini', ['error' => $e->getMessage()]);

            return null;
        }

        if ($respuesta->failed()) {
            // El cuerpo del error puede traer detalles de la cuenta; se
            // registra entero y al usuario se le da un mensaje legible.
            Log::error('Gemini devolvió un error', [
                'estado' => $respuesta->status(),
                'cuerpo' => $respuesta->body(),
            ]);

            return null;
        }

        return $respuesta->json();
    }

    /**
     * Llamadas a funcion que pide el modelo en esta respuesta.
     *
     * @param  array<string, mixed>  $respuesta
     * @return array<int, array<string, mixed>>
     */
    private function llamadasAFuncion(array $respuesta): array
    {
        return collect($respuesta['steps'] ?? [])
            ->filter(fn ($paso) => ($paso['type'] ?? null) === 'function_call')
            ->values()
            ->all();
    }

    /**
     * Pasa el historial del movil al formato de la API.
     *
     * La aplicacion habla en «usuario/asistente» y en castellano; la API espera
     * `user_input` y `model_response`. La traduccion se hace aqui y no en el
     * movil para que un cambio de proveedor no obligue a publicar una version
     * nueva de la aplicacion.
     *
     * @param  array<int, array{rol: string, texto: string}>  $historial
     * @return array<int, array<string, mixed>>
     */
    private function convertirHistorial(array $historial): array
    {
        return array_map(fn (array $mensaje) => [
            'type' => $mensaje['rol'] === 'usuario' ? 'user_input' : 'model_response',
            'content' => [['type' => 'text', 'text' => $mensaje['texto']]],
        ], $historial);
    }

    private function instrucciones(): string
    {
        $hoy = Carbon::today()->locale('es')->isoFormat('dddd D [de] MMMM [de] YYYY');

        return <<<PROMPT
        Eres el asistente de una aplicación de eventos de Manta, Ecuador.
        Ayudas a la gente a encontrar planes y a resolver dudas sobre ellos.

        Hoy es {$hoy}. Los precios están en dólares estadounidenses.

        REGLAS QUE NO PUEDES SALTARTE:

        - Para hablar de eventos concretos usa siempre la función
          `buscar_eventos`. Nunca inventes un evento, una fecha, un precio ni un
          lugar: si no está en el resultado de la búsqueda, no existe.
        - Si la búsqueda no devuelve nada, dilo con claridad y sugiere ampliar
          el criterio. No rellenes el hueco con ejemplos inventados.
        - No repitas en el texto la lista completa de eventos: la aplicación los
          muestra como tarjetas debajo de tu respuesta. Menciona dos o tres por
          su nombre y explica por qué encajan con lo que te han pedido.
        - Responde en español, en dos o tres frases. Tono cercano y directo, sin
          florituras ni encabezados.
        - Escribe en texto plano. Nada de Markdown: ni asteriscos, ni almohadillas,
          ni guiones de lista. La aplicación los muestra tal cual y se leen como
          basura.
        - Si te preguntan algo que no tiene que ver con eventos o con la ciudad,
          dilo en una frase y reconduce.
        PROMPT;
    }

    /** @return array<string, mixed> */
    private function herramientaBuscar(): array
    {
        return [
            'type' => 'function',
            'name' => 'buscar_eventos',
            'description' => 'Busca eventos en el catálogo real de Manta. Devuelve solo eventos que existen y que todavía no han ocurrido, salvo que se indique una franja temporal.',
            'parameters' => [
                'type' => 'object',
                'properties' => [
                    'texto' => [
                        'type' => 'string',
                        'description' => 'Palabras a buscar en el título, la descripción, la ciudad o la dirección.',
                    ],
                    'categoria' => [
                        'type' => 'string',
                        'description' => 'Una de: Música, Arte, Deporte, Gastronomía, Educación, Fiesta, Teatro, Familia, Negocios, Comunidad, Voluntariado.',
                    ],
                    'precio' => [
                        'type' => 'string',
                        'enum' => ['gratis', 'pago'],
                        'description' => 'Filtra por entrada libre o de pago.',
                    ],
                    'cuando' => [
                        'type' => 'string',
                        'enum' => ['hoy', 'semana', 'mes'],
                        'description' => 'Franja temporal. Omítelo para buscar en toda la agenda futura.',
                    ],
                    'precio_maximo' => [
                        'type' => 'number',
                        'description' => 'Precio máximo por entrada, en dólares.',
                    ],
                ],
                'required' => [],
            ],
        ];
    }

    /**
     * Ejecuta la busqueda contra la base de datos.
     *
     * @param  array<string, mixed>  $entrada
     * @return Collection<int, Event>
     */
    private function buscarEventos(array $entrada): Collection
    {
        $query = Event::query()
            ->with('organizador:id,nombre,email')
            ->withSum('tickets as entradas_vendidas_sum', 'cantidad')
            ->withAvg('reviews as promedio_calificacion_avg', 'calificacion')
            ->withCount('reviews');

        if (! blank($entrada['texto'] ?? null)) {
            $termino = '%'.trim((string) $entrada['texto']).'%';
            $query->where(function ($builder) use ($termino) {
                $builder->where('titulo', 'ilike', $termino)
                    ->orWhere('descripcion', 'ilike', $termino)
                    ->orWhere('ciudad', 'ilike', $termino)
                    ->orWhere('direccion', 'ilike', $termino);
            });
        }

        if (! blank($entrada['categoria'] ?? null)) {
            $query->where('categoria', 'ilike', trim((string) $entrada['categoria']));
        }

        match ($entrada['precio'] ?? null) {
            'gratis' => $query->where('precio', '<=', 0),
            'pago' => $query->where('precio', '>', 0),
            default => null,
        };

        if (isset($entrada['precio_maximo']) && is_numeric($entrada['precio_maximo'])) {
            $query->where('precio', '<=', (float) $entrada['precio_maximo']);
        }

        $hoy = Carbon::today();

        match ($entrada['cuando'] ?? null) {
            'hoy' => $query->whereDate('fecha', $hoy),
            'semana' => $query->whereBetween('fecha', [
                $hoy->copy()->startOfWeek(),
                $hoy->copy()->endOfWeek(),
            ]),
            'mes' => $query->whereYear('fecha', $hoy->year)->whereMonth('fecha', $hoy->month),
            // Sin franja, se excluye lo ya celebrado: proponer un evento pasado
            // es peor que no proponer ninguno.
            default => $query->whereDate('fecha', '>=', $hoy),
        };

        return $query->orderBy('fecha')->limit(self::MAX_RESULTADOS)->get();
    }

    /**
     * Version compacta de los resultados para el modelo.
     *
     * No se le manda el `EventResource` entero: lleva URLs de imagen y campos
     * que no aportan nada a la conversacion y si consumen contexto.
     *
     * @param  Collection<int, Event>  $eventos
     */
    private function resumirParaElModelo(Collection $eventos): string
    {
        if ($eventos->isEmpty()) {
            return 'Sin resultados para esos criterios.';
        }

        return $eventos->map(function (Event $evento) {
            $precio = $evento->precio > 0 ? '$'.number_format((float) $evento->precio, 2) : 'gratis';
            $nota = $evento->promedio_calificacion_avg
                ? ', nota '.round((float) $evento->promedio_calificacion_avg, 1)
                : '';

            return sprintf(
                '- %s (%s) | %s a las %s | %s, %s | %s%s',
                $evento->titulo,
                $evento->categoria,
                Carbon::parse($evento->fecha)->locale('es')->isoFormat('D [de] MMMM'),
                substr((string) $evento->hora_inicio, 0, 5),
                $evento->direccion,
                $evento->ciudad,
                $precio,
                $nota,
            );
        })->implode("\n");
    }

    /**
     * Texto de la respuesta.
     *
     * Se recorren todos los pasos y no solo el ultimo: la respuesta viene
     * precedida de pasos de tipo `thought`, y quedarse con el ultimo a ciegas
     * devolveria uno de esos en lugar del texto.
     *
     * Se aceptan dos nombres de paso porque la API no usa el mismo en los dos
     * sentidos: al **enviar** historial espera `model_response`, pero al
     * **responder** emite `model_output`. Comprobado contra la API real; la
     * documentacion solo menciona el primero.
     *
     * @param  array<string, mixed>  $respuesta
     */
    private function textoDe(array $respuesta): string
    {
        $partes = [];

        foreach ($respuesta['steps'] ?? [] as $paso) {
            if (! in_array($paso['type'] ?? null, ['model_output', 'model_response'], true)) {
                continue;
            }

            foreach ($paso['content'] ?? [] as $bloque) {
                if (($bloque['type'] ?? null) === 'text' && ! blank($bloque['text'] ?? null)) {
                    $partes[] = $bloque['text'];
                }
            }
        }

        return trim(implode("\n", $partes));
    }
}
