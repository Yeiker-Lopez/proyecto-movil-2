<?php

use App\Http\Middleware\CheckRole;
use App\Http\Middleware\EnsureOrganizerApproved;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'role' => CheckRole::class,
            'organizador.aprobado' => EnsureOrganizerApproved::class,
        ]);

        /*
         * Esto no es codigo muerto aunque lo parezca.
         *
         * Devolver null significa «no redirijas nunca», y es justo lo que
         * necesita una API sin vistas: sin este callback, Laravel intenta
         * redirigir al invitado a la ruta `login`, que aqui no existe, y una
         * peticion sin sesion responde 500 en vez de 401. Solo se salvan las
         * que llegan con `Accept: application/json`.
         */
        $middleware->redirectGuestsTo(fn () => null);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*'),
        );

        $exceptions->render(function (AuthenticationException $exception, Request $request) {
            if ($request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'message' => 'No autenticado. Inicia sesión para continuar.',
                ], 401);
            }
        });

        $exceptions->render(function (NotFoundHttpException $exception, Request $request) {
            if ($request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Recurso no encontrado.',
                ], 404);
            }
        });
    })->create();
