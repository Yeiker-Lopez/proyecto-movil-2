<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Datos de perfil y verificacion del organizador.
 *
 * El registro deja de ser un formulario unico: el usuario elige si viene a
 * asistir o a organizar. Quien organiza aporta ademas los datos del local y
 * queda en estado `pendiente` hasta que un administrador lo valide, de modo que
 * publicar eventos exige rol **y** aprobacion.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Comunes a ambos perfiles. Nullable porque las cuentas que ya
            // existen no los tienen y no se puede inventar una cedula.
            $table->string('cedula', 20)->nullable()->after('email');
            $table->string('celular', 20)->nullable()->after('cedula');
            $table->timestamp('terminos_aceptados_at')->nullable()->after('celular');

            // Solo para organizadores.
            $table->string('nombre_local', 150)->nullable()->after('terminos_aceptados_at');
            $table->string('tipo_eventos', 150)->nullable()->after('nombre_local');
            /** Rutas de las fotos del local, medida antifraude. */
            $table->jsonb('fotos_local')->nullable()->after('tipo_eventos');

            /**
             * null = no aplica (cliente o admin)
             * pendiente | aprobado | rechazado
             */
            $table->string('estado_organizador', 20)->nullable()->after('fotos_local');
            $table->text('motivo_rechazo')->nullable()->after('estado_organizador');
            $table->timestamp('revisado_at')->nullable()->after('motivo_rechazo');
            $table->foreignId('revisado_por')->nullable()->after('revisado_at')
                ->constrained('users')->nullOnDelete();

            $table->index('estado_organizador');
        });

        // Los organizadores que ya existian se dan por aprobados: no tendria
        // sentido bloquear cuentas que llevan tiempo publicando.
        DB::table('users')
            ->where('role', 'organizador')
            ->update(['estado_organizador' => 'aprobado', 'revisado_at' => now()]);
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['revisado_por']);
            $table->dropIndex(['estado_organizador']);
            $table->dropColumn([
                'cedula',
                'celular',
                'terminos_aceptados_at',
                'nombre_local',
                'tipo_eventos',
                'fotos_local',
                'estado_organizador',
                'motivo_rechazo',
                'revisado_at',
                'revisado_por',
            ]);
        });
    }
};
