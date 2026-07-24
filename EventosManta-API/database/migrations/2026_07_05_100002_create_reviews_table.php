<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Reseñas de eventos (una por usuario y evento).
     */
    public function up(): void
    {
        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('usuario_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('evento_id')->constrained('events')->cascadeOnDelete();
            $table->unsignedTinyInteger('calificacion');
            $table->text('comentario')->nullable();
            $table->timestamps();

            $table->unique(['usuario_id', 'evento_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reviews');
    }
};
