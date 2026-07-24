<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('scan_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organizador_id')->constrained('users')->cascadeOnDelete();
            $table->string('codigo_unico', 50);
            $table->string('status', 20);
            $table->string('message')->nullable();
            $table->string('titular')->nullable();
            $table->string('zona')->nullable();
            $table->foreignId('evento_id')->nullable()->constrained('events')->nullOnDelete();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['organizador_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('scan_logs');
    }
};
