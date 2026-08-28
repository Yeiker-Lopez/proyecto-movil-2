<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Permisivo en desarrollo, para que Expo Go alcance la API desde cualquier
    | IP de la red local sin tener que apuntarla aquí.
    |
    | En producción se restringe con `CORS_ALLOWED_ORIGINS` en el `.env`, que
    | acepta varios origenes separados por comas:
    |
    |     CORS_ALLOWED_ORIGINS=https://eventosmanta.com,https://www.eventosmanta.com
    |
    | Esto solo afecta a los navegadores. La aplicación de Expo no pasa por CORS,
    | asi que cerrarlo no la rompe; protege a la compilacion web y a cualquier
    | panel que se sirva mas adelante desde un dominio.
    |
    */

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_map(
        trim(...),
        explode(',', (string) env('CORS_ALLOWED_ORIGINS', '*')),
    ),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => false,

];
