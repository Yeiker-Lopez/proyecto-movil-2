<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ImageUploadRequest;
use App\Models\Event;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;

class ImageController extends Controller
{
    /**
     * Subir imagen de un evento (principal o extra).
     */
    public function store(ImageUploadRequest $request, Event $event): JsonResponse
    {
        if ($request->user()->cannot('uploadImage', $event)) {
            return ApiResponse::error(
                'No tienes permiso para modificar este evento.',
                status: 403,
            );
        }
        $archivo = $request->file('imagen');
        $ruta = $archivo->store('events', 'public');
        $urlPublica = Storage::disk('public')->url($ruta);
        if (blank($event->imagen_url)) {
            $event->update(['imagen_url' => $urlPublica]);

            return ApiResponse::success([
                'imagen_url' => $urlPublica,
                'tipo' => 'principal',
                'imagenes_extra' => $event->imagenes_extra ?? [],
            ], 'Imagen principal subida correctamente.', 201);
        }
        $extras = $event->imagenes_extra ?? [];
        if (count($extras) >= 3) {
            Storage::disk('public')->delete($ruta);

            return ApiResponse::error(
                'Este evento ya tiene el máximo de imágenes permitidas (1 principal y 3 adicionales).',
                status: 422,
            );
        }
        $extras[] = $urlPublica;
        $event->update(['imagenes_extra' => $extras]);

        return ApiResponse::success([
            'imagen_url' => $urlPublica,
            'tipo' => 'extra',
            'imagenes_extra' => $extras,
        ], 'Imagen adicional subida correctamente.', 201);
    }

    // `autorizarGestionEvento` se retiro: era identico palabra por palabra al
    // de EventController. Ahora lo resuelve EventPolicy.
}
