<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Quien sigue a que organizador.
 *
 * Es una tabla pivote entre `users` y `users`: el seguidor puede ser cualquier
 * cuenta y el seguido tiene que ser un organizador, cosa que valida el
 * controlador y no la base de datos, porque el rol puede cambiar con el tiempo
 * y no queremos que un cambio de rol rompa filas ya existentes.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('seguimientos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('usuario_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('organizador_id')->constrained('users')->cascadeOnDelete();
            $table->timestamps();

            // Seguir dos veces al mismo organizador no significa nada: lo
            // impide la base de datos y no solo el controlador.
            $table->unique(['usuario_id', 'organizador_id']);
            // El contador de seguidores de un perfil se consulta en cada
            // visita; sin este indice seria un recorrido completo.
            $table->index('organizador_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('seguimientos');
    }
};
