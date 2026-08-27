<?php

return [

    /*
     * Asistente de eventos, sobre la API de Gemini de Google.
     *
     * La clave vive aqui y no en el movil a proposito: incrustada en la
     * aplicacion, cualquiera podria extraerla del paquete instalado.
     *
     * Se obtiene gratis en https://aistudio.google.com/apikey
     */
    'gemini' => [
        'key' => env('GEMINI_API_KEY'),
        // Flash-Lite es el mas rapido y el que mas margen deja en la capa
        // gratuita. Para buscar eventos no hace falta mas.
        'model' => env('GEMINI_MODEL', 'gemini-3.5-flash-lite'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

];
