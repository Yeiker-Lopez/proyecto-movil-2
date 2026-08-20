<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\EventRequest;
use App\Http\Resources\EventResource;
use App\Models\Event;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class EventController extends Controller
{
    /**
     * Listado público de eventos con filtros y paginación.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Event::query()
            ->with('organizador:id,nombre,email')
            ->withSum('tickets as entradas_vendidas_sum', 'cantidad')
            ->withAvg('reviews as promedio_calificacion_avg', 'calificacion')
            ->withCount('reviews');
        if ($request->filled('q')) {
            $termino = '%'.$request->string('q')->trim()->value().'%';
            $query->where(function ($builder) use ($termino) {
                $builder->where('titulo', 'ilike', $termino)
                    ->orWhere('ciudad', 'ilike', $termino)
                    ->orWhere('direccion', 'ilike', $termino)
                    ->orWhere('descripcion', 'ilike', $termino);
            });
        }
        if ($request->filled('categoria')) {
            $query->where('categoria', 'ilike', $request->string('categoria')->trim()->value());
        }
        // La portada pide los destacados al servidor. Antes se filtraba en el
        // movil sobre la primera pagina, de modo que un destacado que cayera
        // fuera de los 15 primeros era invisible.
        if ($request->boolean('destacados')) {
            $query->where('destacado', true);
        }

        if ($request->filled('precio')) {
            match ($request->string('precio')->lower()->value()) {
                'gratis' => $query->where('precio', '<=', 0),
                'pago' => $query->where('precio', '>', 0),
                default => null,
            };
        }
        $hoy = Carbon::today();
        if ($request->filled('fecha')) {
            match ($request->string('fecha')->lower()->value()) {
                'hoy' => $query->whereDate('fecha', $hoy),
                'semana' => $query->whereBetween('fecha', [
                    $hoy->copy()->startOfWeek(),
                    $hoy->copy()->endOfWeek(),
                ]),
                'mes' => $query->whereYear('fecha', $hoy->year)
                    ->whereMonth('fecha', $hoy->month),
                default => null,
            };
        } elseif (! $request->boolean('incluir_pasados')) {
            $query->whereDate('fecha', '>=', $hoy);
        }

        // El orden lo manda la proximidad del evento. Antes iba primero
        // orderByDesc(created_at), que casi nunca empata y dejaba inalcanzables
        // los otros dos criterios: se devolvian los ultimos eventos creados y no
        // los mas proximos, de modo que un evento publicado hace un mes que
        // ocurre manana no aparecia. created_at queda solo como desempate.
        $porPagina = min(max($request->integer('per_page', 15), 1), 50);

        // El orden por defecto es la proximidad del evento. `orden` permite a
        // la portada pedir secciones distintas sin traerse el catalogo entero
        // al movil y reordenarlo alli.
        //
        // NULLS LAST es imprescindible: en PostgreSQL un DESC coloca los nulos
        // primero, asi que sin esto «Mejor valorados» abriria con los eventos
        // que todavia no tienen ninguna resena.
        // Cada orden exige ademas que el evento tenga el dato por el que se
        // ordena. Sin el `has()`, «Mejor valorados» devolvia el catalogo
        // entero: como ningun evento tiene resenas todavia, todos empataban en
        // nulo y la seccion quedaba indistinguible de un listado normal. Que
        // devuelva cero es la respuesta correcta: la portada oculta las
        // secciones vacias y volvera a mostrarla en cuanto haya resenas.
        match ($request->string('orden')->lower()->value()) {
            'calificacion' => $query
                ->has('reviews')
                ->orderByRaw('promedio_calificacion_avg DESC NULLS LAST')
                ->orderByDesc('reviews_count'),
            'populares' => $query
                ->has('tickets')
                ->orderByRaw('entradas_vendidas_sum DESC NULLS LAST'),
            default => null,
        };

        $eventos = $query
            ->orderBy('fecha')
            ->orderBy('hora_inicio')
            ->orderByDesc('created_at')
            ->paginate($porPagina);

        return ApiResponse::success([
            'events' => EventResource::collection($eventos->items()),
            'pagination' => [
                'current_page' => $eventos->currentPage(),
                'last_page' => $eventos->lastPage(),
                'per_page' => $eventos->perPage(),
                'total' => $eventos->total(),
            ],
        ]);
    }

    /**
     * Eventos del organizador autenticado, **incluidos los ya celebrados**.
     *
     * El panel reutilizaba GET /events y filtraba por autor en el cliente, pero
     * ese listado oculta por defecto las fechas pasadas: un organizador no
     * podia consultar el historico de sus eventos, sus asistentes ni sus
     * ingresos ya cerrados.
     */
    public function mine(Request $request): JsonResponse
    {
        $porPagina = min(max($request->integer('per_page', 15), 1), 50);
        $eventos = Event::query()
            ->where('organizador_id', $request->user()->id)
            ->with('organizador:id,nombre,email')
            ->withSum('tickets as entradas_vendidas_sum', 'cantidad')
            ->withAvg('reviews as promedio_calificacion_avg', 'calificacion')
            ->withCount('reviews')
            // El mas proximo primero, y los pasados al final por orden inverso.
            ->orderByRaw('CASE WHEN fecha >= CURRENT_DATE THEN 0 ELSE 1 END')
            ->orderByRaw('CASE WHEN fecha >= CURRENT_DATE THEN fecha END ASC')
            ->orderByRaw('CASE WHEN fecha < CURRENT_DATE THEN fecha END DESC')
            ->paginate($porPagina);

        return ApiResponse::success([
            'events' => EventResource::collection($eventos->items()),
            'pagination' => [
                'current_page' => $eventos->currentPage(),
                'last_page' => $eventos->lastPage(),
                'per_page' => $eventos->perPage(),
                'total' => $eventos->total(),
            ],
        ]);
    }

    /**
     * Detalle público de un evento.
     */
    public function show(Event $event): JsonResponse
    {
        $event->load('organizador:id,nombre,email')
            ->loadSum('tickets as entradas_vendidas_sum', 'cantidad')
            ->loadAvg('reviews as promedio_calificacion_avg', 'calificacion')
            ->loadCount('reviews');

        return ApiResponse::success([
            'event' => new EventResource($event),
        ]);
    }

    /**
     * Crear evento (cualquier usuario autenticado).
     */
    public function store(EventRequest $request): JsonResponse
    {
        $user = $request->user();
        $payload = $request->validatedPayload();
        $payload['organizador_id'] = $user->isAdmin() && $request->filled('organizador_id')
            ? (int) $request->input('organizador_id')
            : $user->id;
        $event = Event::query()->create($payload);
        $event->load('organizador:id,nombre,email');

        return ApiResponse::success([
            'event' => new EventResource($event),
        ], 'Evento publicado correctamente.', 201);
    }

    /**
     * Actualizar evento (solo su organizador o admin).
     */
    public function update(EventRequest $request, Event $event): JsonResponse
    {
        if ($request->user()->cannot('update', $event)) {
            return ApiResponse::error(
                'No tienes permiso para modificar este evento.',
                status: 403,
            );
        }
        $payload = $request->validatedPayload();
        if (isset($payload['capacidad'])) {
            $vendidas = $event->entradasVendidas();
            if ((int) $payload['capacidad'] < $vendidas) {
                return ApiResponse::error(
                    "La capacidad no puede ser menor a las {$vendidas} entradas ya vendidas.",
                    status: 422,
                );
            }
        }
        $event->update($payload);
        $event->load('organizador:id,nombre,email')
            ->loadSum('tickets as entradas_vendidas_sum', 'cantidad')
            ->loadAvg('reviews as promedio_calificacion_avg', 'calificacion')
            ->loadCount('reviews');

        return ApiResponse::success([
            'event' => new EventResource($event),
        ], 'Evento actualizado correctamente.');
    }

    /**
     * Eliminar evento (solo su organizador o admin).
     */
    public function destroy(Request $request, Event $event): JsonResponse
    {
        if ($request->user()->cannot('delete', $event)) {
            return ApiResponse::error(
                'No tienes permiso para modificar este evento.',
                status: 403,
            );
        }
        $event->delete();

        return ApiResponse::success(message: 'Evento eliminado correctamente.');
    }

    // `autorizarGestionEvento` se retiro: era identico palabra por palabra al
    // de ImageController. Ahora lo resuelve EventPolicy.
}
