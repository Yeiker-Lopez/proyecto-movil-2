<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AiChatController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\EventController;
use App\Http\Controllers\Api\FavoriteController;
use App\Http\Controllers\Api\ImageController;
use App\Http\Controllers\Api\OrganizerController;
use App\Http\Controllers\Api\ProfileMediaController;
use App\Http\Controllers\Api\PublicationController;
use App\Http\Controllers\Api\PublicOrganizerController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\ScanLogController;
use App\Http\Controllers\Api\TicketController;
use Illuminate\Support\Facades\Route;

// Limite de 5 intentos por minuto. En Laravel 11+ el grupo `api` no trae
// throttle por defecto, asi que estas dos rutas aceptaban intentos ilimitados.
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:5,1');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

Route::get('/events', [EventController::class, 'index']);

/*
 * `/events/mine` va declarada ANTES que `/events/{event}`.
 *
 * Laravel resuelve en orden: si la comodin fuera primero, capturaria la
 * palabra «mine» como identificador de evento y el binding devolveria 404.
 * Lleva su propia autenticacion porque no puede vivir dentro del grupo, que
 * se declara mas abajo.
 */
Route::get('/events/mine', [EventController::class, 'mine'])
    ->middleware(['auth:sanctum', 'role:organizador,admin']);

Route::get('/events/{event}', [EventController::class, 'show']);
Route::get('/events/{event}/reviews', [ReviewController::class, 'index']);

/*
 * Perfil publico de un organizador. Se ve sin cuenta, igual que la ficha de un
 * evento: es la pagina que el organizador ensena para que le sigan.
 */
Route::get('/organizers/{organizador}', [PublicOrganizerController::class, 'show']);
Route::get('/organizers/{organizador}/events', [PublicOrganizerController::class, 'events']);
Route::get('/organizers/{organizador}/reviews', [PublicOrganizerController::class, 'reviews']);

/*
 * Muro del organizador.
 *
 * Se lee sin cuenta, igual que su perfil. Escribir —publicar o comentar— vive
 * mas abajo, dentro del grupo con sesion.
 */
Route::get('/organizers/{organizador}/publications', [PublicationController::class, 'index']);
Route::get('/publications/{publicacion}', [PublicationController::class, 'show']);
Route::get('/publications/{publicacion}/comments', [PublicationController::class, 'comments']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/me', [AuthController::class, 'updateProfile']);

    Route::post('/tickets', [TicketController::class, 'store']);
    Route::get('/tickets/my', [TicketController::class, 'myTickets']);

    /*
     * Zona del organizador.
     *
     * Hasta ahora estas rutas solo exigian sesion, de modo que un usuario con
     * rol `cliente` podia publicar eventos, validar entradas ajenas y consultar
     * asistentes. El middleware CheckRole existia y no lo usaba ninguna ruta.
     *
     * La propiedad de cada evento la sigue comprobando el controlador: el rol
     * dice quien puede gestionar eventos, no cuales.
     */
    Route::middleware('role:organizador,admin')->group(function () {
        // Consultar lo propio no exige aprobacion: un organizador pendiente
        // puede ver su panel vacio, pero no publicar.
        Route::get('/organizer/stats', [OrganizerController::class, 'stats']);
        Route::get('/organizer/sales', [OrganizerController::class, 'ventasPorEvento']);
        Route::get('/events/{event}/attendees', [TicketController::class, 'attendees']);
        Route::post('/tickets/validate', [TicketController::class, 'validateQr']);
        Route::get('/scans/recent', [ScanLogController::class, 'index']);

        // Publicar y cobrar exige ademas que un administrador haya validado
        // los datos del local.
        Route::middleware('organizador.aprobado')->group(function () {
            Route::post('/events', [EventController::class, 'store']);
            Route::put('/events/{event}', [EventController::class, 'update']);
            Route::delete('/events/{event}', [EventController::class, 'destroy']);
            Route::post('/events/{event}/images', [ImageController::class, 'store']);

            /*
             * Publicaciones. Comparten grupo con los eventos porque exigen lo
             * mismo: rol de organizador y local aprobado.
             */
            Route::get('/organizer/linkable-events', [PublicationController::class, 'linkableEvents']);
            Route::post('/me/venue-photos', [ProfileMediaController::class, 'storeVenuePhoto']);
            Route::delete('/me/venue-photos', [ProfileMediaController::class, 'destroyVenuePhoto']);
            Route::post('/publications/media', [PublicationController::class, 'media']);
            Route::post('/publications', [PublicationController::class, 'store']);
            Route::delete('/publications/{publicacion}', [PublicationController::class, 'destroy']);
        });
    });

    /*
     * Panel del administrador: moderacion de solicitudes de organizador y
     * retirada de eventos que incumplan las normas.
     */
    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::get('/resumen', [AdminController::class, 'resumen']);
        Route::get('/solicitudes', [AdminController::class, 'solicitudes']);
        Route::get('/solicitudes/{usuario}', [AdminController::class, 'verSolicitud']);
        Route::post('/solicitudes/{usuario}/aprobar', [AdminController::class, 'aprobar']);
        Route::post('/solicitudes/{usuario}/rechazar', [AdminController::class, 'rechazar']);
        Route::delete('/events/{event}', [AdminController::class, 'eliminarEvento']);
    });

    /*
     * Asistente de eventos. Requiere sesion: cada peticion cuesta dinero en la
     * API del modelo, asi que no puede quedar abierta a cualquiera.
     */
    Route::post('/ai/chat', [AiChatController::class, 'chat']);

    // Seguir exige sesion: hay que saber quien sigue.
    Route::post('/organizers/{organizador}/follow', [PublicOrganizerController::class, 'follow']);
    Route::delete('/organizers/{organizador}/follow', [PublicOrganizerController::class, 'unfollow']);
    Route::get('/me/following', [PublicOrganizerController::class, 'following']);

    Route::get('/favorites', [FavoriteController::class, 'index']);
    Route::post('/favorites', [FavoriteController::class, 'store']);
    Route::delete('/favorites/{eventoId}', [FavoriteController::class, 'destroy']);

    /*
     * Lo que un usuario sube sobre si mismo.
     *
     * La foto y la galeria las tiene cualquiera; las del local viven mas abajo,
     * en el grupo de organizador aprobado, porque son del negocio.
     */
    Route::post('/me/photo', [ProfileMediaController::class, 'storeAvatar']);
    Route::delete('/me/photo', [ProfileMediaController::class, 'destroyAvatar']);
    Route::post('/me/gallery', [ProfileMediaController::class, 'storeGalleryPhoto']);
    Route::delete('/me/gallery', [ProfileMediaController::class, 'destroyGalleryPhoto']);

    Route::post('/publications/{publicacion}/comments', [PublicationController::class, 'comment']);
    Route::delete('/publication-comments/{comentario}', [PublicationController::class, 'deleteComment']);

    Route::post('/reviews', [ReviewController::class, 'store']);
});
