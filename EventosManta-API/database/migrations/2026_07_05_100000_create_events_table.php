<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Eventos publicados por organizadores.
     */
    public function up(): void
    {
        Schema::create('events', function (Blueprint $table) {
            $table->id();
            $table->string('titulo', 200);
            $table->text('descripcion');
            $table->string('categoria', 80);
            $table->date('fecha');
            $table->time('hora_inicio');
            $table->time('hora_fin');
            $table->string('ciudad', 100);
            $table->string('direccion', 255);
            $table->decimal('latitud', 10, 8)->nullable();
            $table->decimal('longitud', 11, 8)->nullable();
            $table->decimal('precio', 8, 2)->default(0);
            $table->unsignedInteger('capacidad');
            $table->string('imagen_url')->nullable();
            $table->jsonb('imagenes_extra')->nullable();
            $table->boolean('destacado')->default(false);
            $table->foreignId('organizador_id')->constrained('users')->cascadeOnDelete();
            $table->timestamps();

            $table->index('fecha');
            $table->index('categoria');
            $table->index('destacado');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('events');
    }
};
