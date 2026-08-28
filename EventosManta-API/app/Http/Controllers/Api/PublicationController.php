<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\PublicationCommentResource;
use App\Http\Resources\PublicationResource;
use App\Models\Event;
use App\Models\Publication;
use App\Models\PublicationComment;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

/**
 * El muro de un organizador: publicaciones y sus comentarios.
 *
 * Leer es publico —la pagina del organizador se ve sin cuenta—; escribir
 * exige sesion. Publicar, ademas, exige ser un organizador aprobado.
 */
class PublicationController extends Controller
{
    private const POR_PAGINA = 12;

    /** Maximo de piezas —fotos o videos— por publicacion. */
    private const MAX_MEDIOS = 10;

    /** Una foto: 5 MB, como el resto de la API. */
    private const MAX_KB_FOTO = 5120;

    /** Un video: 50 MB. Es lo que cabe en un clip de movil de medio minuto. */
    private const MAX_KB_VIDEO = 51200;

    /**
     * Igual que en el perfil publico: un organizador no aprobado no existe de
     * cara a un visitante. 404 y no 403.
     */
    private function aprobadoOFalla(User $organizador): void
    {
        if (! $organizador->puedePublicar()) {
            abort(404);
        }
    }

    /** Las publicaciones de un organizador, de la mas nueva a la mas vieja. */
    public function index(Request $request, User $organizador): JsonResponse
    {
        $this->aprobadoOFalla($organizador);

        $pagina = Publication::query()
            ->where('organizador_id', $organizador->id)
            /*
             * `withCount` y no `with('comentarios')`: la cuadricula solo
             * ensena el numero. Traer los comentarios de doce publicaciones
             * para contarlos y tirarlos seria pagar la lista entera por un
             * digito.
             */
            ->withCount('comentarios')
            ->with(['evento', 'organizador'])
            ->latest()
            ->paginate(self::POR_PAGINA);

        return ApiResponse::success([
            'publicaciones' => PublicationResource::collection(
                $pagina->items(),
            ),
            'total' => $pagina->total(),
            'pagina' => $pagina->currentPage(),
            'ultima_pagina' => $pagina->lastPage(),
        ]);
    }

    public function show(Publication $publicacion): JsonResponse
    {
        $this->aprobadoOFalla($publicacion->organizador);

        $publicacion->loadCount('comentarios');
        $publicacion->load(['evento', 'organizador']);

        return ApiResponse::success([
            'publicacion' => new PublicationResource($publicacion),
        ]);
    }

    /**
     * Subir una pieza suelta —foto o video— y quedarse con su URL y su tipo.
     *
     * Va aparte de `store` porque una publicacion nace ya con sus medios: no
     * hay a que colgarlos todavia. La pantalla sube uno a uno, junta lo que
     * devuelve esto y solo entonces crea la publicacion. Asi, ademas, se puede
     * quitar algo del carrete antes de publicar sin haber creado nada.
     *
     * **El tipo lo decide el servidor**, que es quien ve el archivo de verdad.
     * Deducirlo de la extension en el telefono es fragil: una ruta firmada o
     * con parametros deja de terminar en `.mp4` y el reproductor no aparece.
     */
    public function media(Request $request): JsonResponse
    {
        $request->validate([
            'archivo' => [
                'required',
                'file',
                'mimes:jpg,jpeg,png,webp,mp4,mov,m4v',
                'max:'.self::MAX_KB_VIDEO,
            ],
        ], [
            'archivo.required' => 'Elige una foto o un vídeo.',
            'archivo.mimes' => 'Solo aceptamos fotos JPG, PNG o WEBP y vídeos MP4 o MOV.',
            'archivo.max' => 'El archivo no puede pasar de 50 MB.',
        ]);

        $archivo = $request->file('archivo');
        $esVideo = str_starts_with((string) $archivo->getMimeType(), 'video/');

        // El limite del video es generoso porque un clip pesa; el de la foto
        // no tiene por que heredarlo. Una imagen de 30 MB es un descuido, no
        // una intencion, y subirla arruina la carga de quien luego la mire.
        if (! $esVideo && $archivo->getSize() > self::MAX_KB_FOTO * 1024) {
            return ApiResponse::error(
                'Una foto no puede pasar de 5 MB.',
                status: 422,
            );
        }

        $ruta = $archivo->store('publications', 'public');

        return ApiResponse::success(
            [
                'url' => Storage::disk('public')->url($ruta),
                'tipo' => $esVideo ? 'video' : 'foto',
            ],
            $esVideo ? 'Vídeo subido.' : 'Foto subida.',
            201,
        );
    }

    /**
     * Publicar.
     *
     * `evento_id` solo se acepta si el evento es **suyo**. Sin esa regla
     * cualquier organizador podria colgar sus fotos del evento de otro y
     * quedarse con el boton de compra.
     */
    public function store(Request $request): JsonResponse
    {
        $usuario = $request->user();

        if (! $usuario->puedePublicar()) {
            return ApiResponse::error(
                'Tu cuenta de organizador todavía no está aprobada.',
                status: 403,
            );
        }

        $datos = $request->validate([
            'texto' => ['nullable', 'string', 'max:2000'],
            'medios' => ['required', 'array', 'min:1', 'max:'.self::MAX_MEDIOS],
            'medios.*.tipo' => ['required', Rule::in(['foto', 'video'])],
            'medios.*.url' => ['required', 'string', 'url', 'max:2048'],
            'evento_id' => [
                'nullable',
                Rule::exists('events', 'id')
                    ->where('organizador_id', $usuario->id),
            ],
        ], [
            'medios.required' => 'Una publicación necesita al menos una foto o un vídeo.',
            'medios.max' => 'Como máximo '.self::MAX_MEDIOS.' piezas por publicación.',
            'evento_id.exists' => 'Ese evento no es tuyo.',
        ]);

        $publicacion = Publication::create([
            'organizador_id' => $usuario->id,
            'evento_id' => $datos['evento_id'] ?? null,
            'texto' => $datos['texto'] ?? null,
            'medios' => array_values($datos['medios']),
        ]);

        $publicacion->loadCount('comentarios');
        $publicacion->load(['evento', 'organizador']);

        return ApiResponse::success(
            ['publicacion' => new PublicationResource($publicacion)],
            'Publicación creada.',
            201,
        );
    }

    public function destroy(Request $request, Publication $publicacion): JsonResponse
    {
        if ($request->user()->cannot('delete', $publicacion)) {
            return ApiResponse::error(
                'No tienes permiso para borrar esta publicación.',
                status: 403,
            );
        }

        $publicacion->delete();

        return ApiResponse::success(message: 'Publicación eliminada.');
    }

    /** Comentarios, del mas viejo al mas nuevo: se leen como una conversacion. */
    public function comments(Publication $publicacion): JsonResponse
    {
        $this->aprobadoOFalla($publicacion->organizador);

        $comentarios = $publicacion->comentarios()
            ->with('usuario')
            ->oldest()
            ->get();

        return ApiResponse::success([
            'comentarios' => PublicationCommentResource::collection($comentarios),
        ]);
    }

    /**
     * Comentar.
     *
     * Lo puede hacer cualquiera con sesion, incluido el propio organizador
     * —responder en su muro es lo normal— y sin haber comprado nada: esto no
     * es una resena, es una conversacion sobre una foto.
     */
    public function comment(Request $request, Publication $publicacion): JsonResponse
    {
        $this->aprobadoOFalla($publicacion->organizador);

        $datos = $request->validate([
            'texto' => ['required', 'string', 'max:500'],
        ], [
            'texto.required' => 'Escribe algo antes de enviar.',
            'texto.max' => 'El comentario no puede pasar de 500 caracteres.',
        ]);

        $comentario = $publicacion->comentarios()->create([
            'usuario_id' => $request->user()->id,
            'texto' => trim($datos['texto']),
        ]);

        $comentario->load('usuario');

        return ApiResponse::success(
            ['comentario' => new PublicationCommentResource($comentario)],
            'Comentario publicado.',
            201,
        );
    }

    public function deleteComment(
        Request $request,
        PublicationComment $comentario,
    ): JsonResponse {
        if ($request->user()->cannot('delete', $comentario)) {
            return ApiResponse::error(
                'No tienes permiso para borrar este comentario.',
                status: 403,
            );
        }

        $comentario->delete();

        return ApiResponse::success(message: 'Comentario eliminado.');
    }

    /**
     * Los eventos que el organizador puede enlazar al publicar.
     *
     * Van todos, pasados y futuros: el sentido de las publicaciones es
     * precisamente ensenar fotos de lo que ya se hizo. Solo el minimo para
     * pintar una lista de seleccion.
     */
    public function linkableEvents(Request $request): JsonResponse
    {
        $eventos = Event::query()
            ->where('organizador_id', $request->user()->id)
            ->orderByDesc('fecha')
            ->get(['id', 'titulo', 'fecha', 'imagen_url', 'precio'])
            ->map(fn (Event $evento) => [
                'id' => (string) $evento->id,
                'titulo' => $evento->titulo,
                'fecha' => $evento->fecha?->toDateString(),
                'imagen_url' => $evento->imagen_url,
                'precio' => $evento->precio !== null
                    ? (float) $evento->precio
                    : null,
                'proximo' => $evento->fecha !== null
                    && $evento->fecha->startOfDay()
                        ->greaterThanOrEqualTo(now()->startOfDay()),
            ]);

        return ApiResponse::success(['eventos' => $eventos]);
    }
}
