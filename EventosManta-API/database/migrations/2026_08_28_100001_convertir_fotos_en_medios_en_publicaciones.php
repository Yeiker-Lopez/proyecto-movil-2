<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * `fotos` pasa a ser `medios`, y cada elemento gana un tipo.
 *
 * La columna guardaba una lista de URLs sueltas. En cuanto entra el video eso
 * deja de bastar: por la URL no se sabe si hay que pintar una imagen o montar
 * un reproductor, y adivinarlo por la extension es fragil —una ruta firmada o
 * con parametros deja de terminar en `.mp4`—.
 *
 * Ahora cada elemento es `{"tipo": "foto"|"video", "url": "..."}`, y lo decide
 * el servidor al recibir el archivo, que es quien conoce su tipo real.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('publicaciones', function (Blueprint $table) {
            $table->jsonb('medios')->nullable()->after('fotos');
        });

        // Lo que ya existe es todo foto: el video no era posible hasta ahora.
        foreach (DB::table('publicaciones')->select('id', 'fotos')->get() as $fila) {
            $urls = json_decode($fila->fotos ?? '[]', true) ?: [];

            DB::table('publicaciones')
                ->where('id', $fila->id)
                ->update([
                    'medios' => json_encode(array_map(
                        fn (string $url) => ['tipo' => 'foto', 'url' => $url],
                        $urls,
                    )),
                ]);
        }

        Schema::table('publicaciones', function (Blueprint $table) {
            $table->jsonb('medios')->nullable(false)->change();
            $table->dropColumn('fotos');
        });
    }

    public function down(): void
    {
        Schema::table('publicaciones', function (Blueprint $table) {
            $table->jsonb('fotos')->nullable()->after('medios');
        });

        foreach (DB::table('publicaciones')->select('id', 'medios')->get() as $fila) {
            $medios = json_decode($fila->medios ?? '[]', true) ?: [];

            DB::table('publicaciones')
                ->where('id', $fila->id)
                ->update([
                    'fotos' => json_encode(array_values(array_map(
                        fn (array $m) => $m['url'],
                        array_filter($medios, fn (array $m) => $m['tipo'] === 'foto'),
                    ))),
                ]);
        }

        Schema::table('publicaciones', function (Blueprint $table) {
            $table->jsonb('fotos')->nullable(false)->change();
            $table->dropColumn('medios');
        });
    }
};
