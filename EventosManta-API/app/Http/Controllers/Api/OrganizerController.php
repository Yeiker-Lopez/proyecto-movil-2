<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Panel del organizador.
 *
 * Va tras `role:organizador,admin`. No exige aprobacion: un organizador
 * pendiente puede mirar su panel, aunque este vacio.
 */
class OrganizerController extends Controller
{
    /**
     * Cifras del organizador autenticado, en una sola consulta.
     *
     * El movil las calculaba pidiendo primero sus eventos y despues los
     * asistentes de cada uno, uno por uno: un organizador con diez eventos
     * generaba once peticiones para pintar tres numeros.
     *
     * El LEFT JOIN multiplica las filas de events por sus tickets, asi que los
     * eventos se cuentan con DISTINCT y solo las sumas van sobre las filas
     * repetidas.
     */
    public function stats(Request $request): JsonResponse
    {
        $organizadorId = $request->user()->id;
        $fila = DB::table('events')
            ->leftJoin('tickets', 'tickets.evento_id', '=', 'events.id')
            ->where('events.organizador_id', $organizadorId)
            ->selectRaw('COUNT(DISTINCT events.id) AS total_eventos')
            ->selectRaw('COUNT(DISTINCT CASE WHEN events.fecha >= CURRENT_DATE THEN events.id END) AS eventos_activos')
            ->selectRaw('COALESCE(SUM(tickets.cantidad), 0) AS entradas_vendidas')
            ->selectRaw('COALESCE(SUM(tickets.total_pagado), 0) AS ingresos')
            ->first();

        return ApiResponse::success([
            'stats' => [
                'total_eventos' => (int) ($fila->total_eventos ?? 0),
                'eventos_activos' => (int) ($fila->eventos_activos ?? 0),
                'entradas_vendidas' => (int) ($fila->entradas_vendidas ?? 0),
                'ingresos' => round((float) ($fila->ingresos ?? 0), 2),
            ],
        ]);
    }

    /**
     * Entradas vendidas por evento, para el panel y las estadisticas.
     *
     * Devuelve un mapa evento -> vendidas en una consulta, en lugar de una
     * peticion de asistentes por cada evento.
     */
    public function ventasPorEvento(Request $request): JsonResponse
    {
        $filas = DB::table('events')
            ->leftJoin('tickets', 'tickets.evento_id', '=', 'events.id')
            ->where('events.organizador_id', $request->user()->id)
            ->groupBy('events.id')
            ->selectRaw('events.id')
            ->selectRaw('COALESCE(SUM(tickets.cantidad), 0) AS vendidas')
            ->selectRaw('COALESCE(SUM(tickets.total_pagado), 0) AS ingresos')
            ->get();

        return ApiResponse::success([
            'ventas' => $filas->mapWithKeys(fn ($fila) => [
                (string) $fila->id => [
                    'vendidas' => (int) $fila->vendidas,
                    'ingresos' => round((float) $fila->ingresos, 2),
                ],
            ]),
        ]);
    }
}
