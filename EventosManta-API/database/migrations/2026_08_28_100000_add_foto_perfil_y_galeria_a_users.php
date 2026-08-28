<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Foto de perfil y galeria personal.
 *
 * Hasta ahora **nadie** tenia cara en la aplicacion: todos los avatares eran
 * las dos primeras letras del nombre sobre un circulo de color. Funciona como
 * respaldo —y se sigue usando cuando no hay foto— pero una plaza de eventos
 * donde nadie tiene rostro se siente vacia.
 *
 * La galeria es del usuario, no del negocio: `fotos_local` ya existe y es otra
 * cosa —son del sitio donde se celebra el evento y las revisa un
 * administrador—. Estas son suyas y las ve en su perfil.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('foto_perfil', 2048)->nullable()->after('nombre');

            // Lista de URLs, igual que `fotos_local` e `imagenes_extra`. Una
            // tabla aparte no aporta nada: una foto de galeria no se consulta,
            // no se comenta y no tiene vida propia.
            $table->jsonb('galeria')->nullable()->after('fotos_local');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['foto_perfil', 'galeria']);
        });
    }
};
