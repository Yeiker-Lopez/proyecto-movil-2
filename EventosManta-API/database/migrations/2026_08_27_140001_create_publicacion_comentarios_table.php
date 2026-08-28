<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Comentarios de una publicacion.
 *
 * Cualquier usuario con sesion puede comentar, tenga entrada o no: aqui no se
 * valora un evento al que se asistio —para eso estan las resenas, que si
 * exigen haber ido—, se conversa sobre una foto.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('publicacion_comentarios', function (Blueprint $table) {
            $table->id();

            $table->foreignId('publicacion_id')
                ->constrained('publicaciones')
                ->cascadeOnDelete();

            $table->foreignId('usuario_id')
                ->constrained('users')
                ->cascadeOnDelete();

            $table->string('texto', 500);

            $table->timestamps();

            $table->index(['publicacion_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('publicacion_comentarios');
    }
};
