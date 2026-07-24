<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Eventos marcados como favoritos por clientes.
     */
    public function up(): void
    {
        Schema::create('favorites', function (Blueprint $table) {
            $table->id();
            $table->foreignId('usuario_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('evento_id')->constrained('events')->cascadeOnDelete();
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['usuario_id', 'evento_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('favorites');
    }
};
