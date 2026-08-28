<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

/**
 * Lo que un usuario sube sobre si mismo: su cara, su galeria y su local.
 *
 * Son tres cosas distintas y por eso no comparten endpoint:
 *
 *   · **Foto de perfil** — una sola, la tiene cualquiera y sale en cada sitio
 *     donde antes salian sus iniciales.
 *   · **Galeria** — suyas, en su perfil. Cualquiera puede tenerlas.
 *   · **Fotos del local** — del negocio, solo organizadores, y hasta hoy se
 *     pedian al registrarse y quedaban congeladas para siempre. Si el
 *     organizador cambiaba de sede, su pagina publica mentia y no habia forma
 *     de arreglarlo desde la aplicacion.
 *
 * Todas las respuestas devuelven el usuario completo para que la pantalla
 * pinte el resultado sin una segunda peticion.
 */
class ProfileMediaController extends Controller
{
    private const MAX_GALERIA = 12;

    private const MAX_LOCAL = 8;

    /** Reglas de una imagen que sube alguien. 5 MB, como el resto de la API. */
    private const REGLAS_IMAGEN = [
        'required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120',
    ];

    private function guardar(Request $request, string $carpeta): string
    {
        return Storage::disk('public')->url(
            $request->file('imagen')->store($carpeta, 'public'),
        );
    }

    /**
     * Borra el archivo del disco si es nuestro.
     *
     * Se comprueba el origen porque `fotos_local` puede contener URLs externas
     * de semillas o de pruebas, y no queremos que un `delete` con una ruta
     * cualquiera pueda tocar nada fuera de la carpeta publica.
     */
    private function borrarSiEsNuestro(?string $url): void
    {
        if (blank($url)) {
            return;
        }

        $base = Storage::disk('public')->url('');
        if (! str_starts_with($url, $base)) {
            return;
        }

        Storage::disk('public')->delete(substr($url, strlen($base)));
    }

    private function respuesta(Request $request, string $mensaje): JsonResponse
    {
        return ApiResponse::success(
            ['user' => new UserResource($request->user()->fresh())],
            $mensaje,
        );
    }

    // ---------------------------------------------------------------- avatar

    public function storeAvatar(Request $request): JsonResponse
    {
        $request->validate(['imagen' => self::REGLAS_IMAGEN], [
            'imagen.required' => 'Elige una foto.',
            'imagen.mimes' => 'La foto debe ser JPG, PNG o WEBP.',
            'imagen.max' => 'La foto no puede pasar de 5 MB.',
        ]);

        $usuario = $request->user();

        // La anterior se borra: si no, cada cambio de foto dejaria un archivo
        // huerfano en el disco para siempre.
        $anterior = $usuario->foto_perfil;

        $usuario->update(['foto_perfil' => $this->guardar($request, 'avatars')]);
        $this->borrarSiEsNuestro($anterior);

        return $this->respuesta($request, 'Foto de perfil actualizada.');
    }

    public function destroyAvatar(Request $request): JsonResponse
    {
        $usuario = $request->user();
        $anterior = $usuario->foto_perfil;

        $usuario->update(['foto_perfil' => null]);
        $this->borrarSiEsNuestro($anterior);

        // Sin foto se vuelve a las iniciales, que nunca dejaron de existir.
        return $this->respuesta($request, 'Foto de perfil quitada.');
    }

    // --------------------------------------------------------------- galeria

    public function storeGalleryPhoto(Request $request): JsonResponse
    {
        $request->validate(['imagen' => self::REGLAS_IMAGEN], [
            'imagen.required' => 'Elige una foto.',
            'imagen.mimes' => 'La foto debe ser JPG, PNG o WEBP.',
            'imagen.max' => 'La foto no puede pasar de 5 MB.',
        ]);

        $usuario = $request->user();
        $galeria = $usuario->galeria ?? [];

        if (count($galeria) >= self::MAX_GALERIA) {
            return ApiResponse::error(
                'Tu galería ya tiene '.self::MAX_GALERIA.' fotos. Quita alguna para añadir otra.',
                status: 422,
            );
        }

        $galeria[] = $this->guardar($request, 'galeria');
        $usuario->update(['galeria' => array_values($galeria)]);

        return $this->respuesta($request, 'Foto añadida.');
    }

    public function destroyGalleryPhoto(Request $request): JsonResponse
    {
        $datos = $request->validate(['url' => ['required', 'string']]);

        $usuario = $request->user();
        $galeria = $usuario->galeria ?? [];

        if (! in_array($datos['url'], $galeria, true)) {
            return ApiResponse::error('Esa foto no está en tu galería.', status: 404);
        }

        $usuario->update([
            'galeria' => array_values(array_diff($galeria, [$datos['url']])),
        ]);
        $this->borrarSiEsNuestro($datos['url']);

        return $this->respuesta($request, 'Foto quitada.');
    }

    // ---------------------------------------------------------- local (fotos)

    public function storeVenuePhoto(Request $request): JsonResponse
    {
        $request->validate(['imagen' => self::REGLAS_IMAGEN], [
            'imagen.required' => 'Elige una foto del local.',
            'imagen.mimes' => 'La foto debe ser JPG, PNG o WEBP.',
            'imagen.max' => 'La foto no puede pasar de 5 MB.',
        ]);

        $usuario = $request->user();
        $fotos = $usuario->fotos_local ?? [];

        if (count($fotos) >= self::MAX_LOCAL) {
            return ApiResponse::error(
                'Tu local ya tiene '.self::MAX_LOCAL.' fotos. Quita alguna para añadir otra.',
                status: 422,
            );
        }

        $fotos[] = $this->guardar($request, 'locales');
        $usuario->update(['fotos_local' => array_values($fotos)]);

        return $this->respuesta($request, 'Foto del local añadida.');
    }

    /**
     * Quitar una foto del local.
     *
     * No se deja bajar de una: el registro las exige, y un organizador
     * aprobado sin ninguna foto tendria una pagina publica vacia y una
     * solicitud que ya no cumple lo que se le pidio.
     */
    public function destroyVenuePhoto(Request $request): JsonResponse
    {
        $datos = $request->validate(['url' => ['required', 'string']]);

        $usuario = $request->user();
        $fotos = $usuario->fotos_local ?? [];

        if (! in_array($datos['url'], $fotos, true)) {
            return ApiResponse::error('Esa foto no es de tu local.', status: 404);
        }

        if (count($fotos) <= 1) {
            return ApiResponse::error(
                'Tu local necesita al menos una foto. Añade otra antes de quitar esta.',
                status: 422,
            );
        }

        $usuario->update([
            'fotos_local' => array_values(array_diff($fotos, [$datos['url']])),
        ]);
        $this->borrarSiEsNuestro($datos['url']);

        return $this->respuesta($request, 'Foto del local quitada.');
    }
}
