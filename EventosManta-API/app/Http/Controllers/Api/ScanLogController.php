<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ScanLog;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ScanLogController extends Controller
{
    /**
     * Últimas validaciones QR del organizador autenticado.
     */
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isOrganizador() && ! $user->isAdmin()) {
            return ApiResponse::error('Solo los organizadores pueden consultar el historial de escaneos.', status: 403);
        }

        $logs = ScanLog::query()
            ->where('organizador_id', $user->id)
            ->with('evento:id,titulo')
            ->latest('created_at')
            ->limit(10)
            ->get()
            ->map(fn (ScanLog $log) => [
                'id' => $log->id,
                'codigo_unico' => $log->codigo_unico,
                'status' => $log->status,
                'message' => $log->message,
                'titular' => $log->titular,
                'zona' => $log->zona,
                'evento_titulo' => $log->evento?->titulo,
                'created_at' => $log->created_at?->toIso8601String(),
            ]);

        return ApiResponse::success([
            'scans' => $logs,
        ]);
    }
}
