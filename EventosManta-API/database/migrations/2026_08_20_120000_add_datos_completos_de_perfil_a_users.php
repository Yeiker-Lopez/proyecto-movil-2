<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Datos que la aplicacion necesita de cada perfil y que el registro no pedia.
 *
 * Todas las columnas son nulables aunque el formulario las exija: en la base
 * ya hay usuarios registrados con el formulario anterior, y hacerlas
 * obligatorias en el esquema dejaria la migracion sin poder ejecutarse. La
 * obligatoriedad la impone `RegisterRequest`, que es donde corresponde.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Comunes a los dos perfiles.
            $table->date('fecha_nacimiento')->nullable()->after('celular');
            $table->string('ciudad', 120)->nullable()->after('fecha_nacimiento');

            // Solo del organizador.
            $table->string('ruc', 13)->nullable()->after('nombre_local');
            $table->string('direccion_local', 255)->nullable()->after('ruc');
            $table->string('web_o_red', 255)->nullable()->after('direccion_local');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'fecha_nacimiento',
                'ciudad',
                'ruc',
                'direccion_local',
                'web_o_red',
            ]);
        });
    }
};
