<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Publicaciones del organizador.
 *
 * Son el muro de su pagina: fotos de un evento que ya paso, adelantos de uno
 * que viene, o simplemente una foto del local. Nacen aparte de `events` a
 * proposito: un evento es una cosa que se vende y tiene fecha, aforo y precio;
 * una publicacion es una cosa que se mira y se comenta. Mezclarlas obligaria a
 * inventar eventos falsos para poder publicar una foto.
 *
 * `evento_id` es opcional y es la bisagra entre las dos: cuando esta, la
 * publicacion enlaza con el evento y —si todavia no ha pasado— la aplicacion
 * ofrece comprar la entrada desde ahi mismo.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('publicaciones', function (Blueprint $table) {
            $table->id();

            $table->foreignId('organizador_id')
                ->constrained('users')
                ->cascadeOnDelete();

            /*
             * Si el evento se borra la publicacion sobrevive sin enlace: las
             * fotos de una fiesta que ocurrio siguen siendo verdad aunque
             * alguien haya borrado su ficha.
             */
            $table->foreignId('evento_id')
                ->nullable()
                ->constrained('events')
                ->nullOnDelete();

            $table->text('texto')->nullable();

            /*
             * Lista ordenada de URLs, igual que `imagenes_extra` en eventos.
             * No hay tabla aparte porque una foto de una publicacion no tiene
             * vida propia: no se consulta, no se comenta y no se reordena sin
             * reordenar el resto.
             */
            $table->jsonb('fotos');

            $table->timestamps();

            // La pagina del organizador pide siempre lo suyo por fecha.
            $table->index(['organizador_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('publicaciones');
    }
};
