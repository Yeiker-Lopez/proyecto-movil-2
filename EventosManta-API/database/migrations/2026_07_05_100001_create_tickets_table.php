<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Entradas compradas o reservadas por clientes.
     */
    public function up(): void
    {
        Schema::create('tickets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('usuario_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('evento_id')->constrained('events')->cascadeOnDelete();
            $table->string('codigo_unico')->unique();
            $table->string('titular', 100);
            $table->string('zona', 80)->default('General');
            $table->unsignedInteger('cantidad')->default(1);
            $table->decimal('precio_pagado', 8, 2)->default(0);
            $table->decimal('total_pagado', 8, 2)->default(0);
            $table->boolean('escaneado')->default(false);
            $table->timestamp('escaneado_at')->nullable();
            $table->timestamps();

            $table->index(['evento_id', 'escaneado']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tickets');
    }
};
