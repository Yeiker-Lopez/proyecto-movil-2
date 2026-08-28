<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * Lo que un usuario sube sobre si mismo: cara, galeria y local.
 *
 * Lo que hay que dejar clavado aqui son las tres reglas que no se ven al usar
 * la aplicacion: que cambiar la foto **borra la anterior** del disco, que un
 * local no puede quedarse sin ninguna foto, y que las del local son solo de
 * organizadores aprobados.
 */
class MediosDelPerfilTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    private function cliente(): User
    {
        return User::query()->create([
            'nombre' => 'Cliente',
            'email' => 'cliente@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_CLIENTE,
        ]);
    }

    private function organizador(string $estado = User::ESTADO_APROBADO): User
    {
        return User::query()->create([
            'nombre' => 'Serenata Producciones',
            'email' => 'serenata@test.com',
            'password' => 'clave12345',
            'role' => User::ROLE_ORGANIZADOR,
            'estado_organizador' => $estado,
            'nombre_local' => 'Concha Acústica',
            'celular' => '0991234567',
            'cedula' => '1312345678',
            'fotos_local' => [],
        ]);
    }

    private function foto(string $nombre = 'yo.jpg'): UploadedFile
    {
        return UploadedFile::fake()->image($nombre, 600, 600);
    }

    // ------------------------------------------------------------ foto de perfil

    public function test_cualquier_usuario_puede_ponerse_foto_de_perfil(): void
    {
        $this->actingAs($this->cliente())
            ->post('/api/me/photo', ['imagen' => $this->foto()])
            ->assertOk()
            ->assertJsonPath('data.user.nombre', 'Cliente');

        $this->assertNotNull(User::first()->foto_perfil);
        $this->assertCount(1, Storage::disk('public')->files('avatars'));
    }

    public function test_cambiar_la_foto_borra_la_anterior_del_disco(): void
    {
        $usuario = $this->cliente();

        $this->actingAs($usuario)->post('/api/me/photo', ['imagen' => $this->foto('una.jpg')]);
        $primera = $usuario->fresh()->foto_perfil;

        $this->actingAs($usuario)->post('/api/me/photo', ['imagen' => $this->foto('otra.jpg')]);
        $segunda = $usuario->fresh()->foto_perfil;

        $this->assertNotSame($primera, $segunda);

        // Lo que importa: no se acumulan huerfanos en el disco.
        $this->assertCount(1, Storage::disk('public')->files('avatars'));
    }

    public function test_quitar_la_foto_devuelve_a_las_iniciales(): void
    {
        $usuario = $this->cliente();
        $this->actingAs($usuario)->post('/api/me/photo', ['imagen' => $this->foto()]);

        $this->actingAs($usuario)->deleteJson('/api/me/photo')->assertOk();

        $this->assertNull($usuario->fresh()->foto_perfil);
        $this->assertCount(0, Storage::disk('public')->files('avatars'));
    }

    public function test_un_pdf_disfrazado_no_pasa_por_foto(): void
    {
        $this->actingAs($this->cliente())
            ->post('/api/me/photo', ['imagen' => UploadedFile::fake()->create('x.pdf', 40)])
            ->assertStatus(422)
            ->assertJsonValidationErrors('imagen');
    }

    public function test_ponerse_foto_exige_sesion(): void
    {
        $this->post('/api/me/photo', ['imagen' => $this->foto()])
            ->assertUnauthorized();
    }

    // ------------------------------------------------------------------ galeria

    public function test_la_galeria_va_acumulando_fotos(): void
    {
        $usuario = $this->cliente();

        $this->actingAs($usuario)->post('/api/me/gallery', ['imagen' => $this->foto('1.jpg')]);
        $this->actingAs($usuario)->post('/api/me/gallery', ['imagen' => $this->foto('2.jpg')])
            ->assertOk()
            ->assertJsonCount(2, 'data.user.galeria');
    }

    public function test_se_puede_quitar_una_foto_de_la_galeria(): void
    {
        $usuario = $this->cliente();
        $this->actingAs($usuario)->post('/api/me/gallery', ['imagen' => $this->foto()]);

        $url = $usuario->fresh()->galeria[0];

        $this->actingAs($usuario)
            ->deleteJson('/api/me/gallery', ['url' => $url])
            ->assertOk()
            ->assertJsonCount(0, 'data.user.galeria');

        $this->assertCount(0, Storage::disk('public')->files('galeria'));
    }

    public function test_no_se_puede_quitar_una_foto_que_no_es_tuya(): void
    {
        $this->actingAs($this->cliente())
            ->deleteJson('/api/me/gallery', ['url' => 'https://cdn.test/ajena.jpg'])
            ->assertNotFound();
    }

    // ------------------------------------------------------------ fotos del local

    public function test_un_organizador_aprobado_anade_fotos_de_su_local(): void
    {
        $this->actingAs($this->organizador())
            ->post('/api/me/venue-photos', ['imagen' => $this->foto('local.jpg')])
            ->assertOk()
            ->assertJsonCount(1, 'data.user.fotos_local');
    }

    public function test_un_cliente_no_toca_fotos_de_local(): void
    {
        $this->actingAs($this->cliente())
            ->post('/api/me/venue-photos', ['imagen' => $this->foto()])
            ->assertForbidden();
    }

    public function test_un_organizador_pendiente_no_toca_fotos_de_local(): void
    {
        $this->actingAs($this->organizador(User::ESTADO_PENDIENTE))
            ->post('/api/me/venue-photos', ['imagen' => $this->foto()])
            ->assertForbidden();
    }

    /**
     * El registro exige al menos una foto del local. Si aqui se pudiera bajar
     * a cero, un organizador aprobado acabaria con una pagina publica vacia y
     * una solicitud que ya no cumple lo que se le pidio.
     */
    public function test_el_local_no_puede_quedarse_sin_ninguna_foto(): void
    {
        $organizador = $this->organizador();
        $this->actingAs($organizador)->post('/api/me/venue-photos', ['imagen' => $this->foto()]);

        $url = $organizador->fresh()->fotos_local[0];

        $this->actingAs($organizador)
            ->deleteJson('/api/me/venue-photos', ['url' => $url])
            ->assertStatus(422);

        $this->assertCount(1, $organizador->fresh()->fotos_local);
    }

    public function test_con_dos_fotos_si_se_puede_quitar_una(): void
    {
        $organizador = $this->organizador();
        $this->actingAs($organizador)->post('/api/me/venue-photos', ['imagen' => $this->foto('a.jpg')]);
        $this->actingAs($organizador)->post('/api/me/venue-photos', ['imagen' => $this->foto('b.jpg')]);

        $url = $organizador->fresh()->fotos_local[0];

        $this->actingAs($organizador)
            ->deleteJson('/api/me/venue-photos', ['url' => $url])
            ->assertOk();

        $this->assertCount(1, $organizador->fresh()->fotos_local);
    }

    // --------------------------------------------------- medios de publicaciones

    public function test_el_servidor_marca_como_video_lo_que_es_video(): void
    {
        $this->actingAs($this->organizador())
            ->post('/api/publications/media', [
                'archivo' => UploadedFile::fake()->create('clip.mp4', 900, 'video/mp4'),
            ])
            ->assertCreated()
            ->assertJsonPath('data.tipo', 'video');
    }

    public function test_el_servidor_marca_como_foto_lo_que_es_foto(): void
    {
        $this->actingAs($this->organizador())
            ->post('/api/publications/media', ['archivo' => $this->foto()])
            ->assertCreated()
            ->assertJsonPath('data.tipo', 'foto');
    }

    /**
     * Una imagen de 30 MB es un descuido, no una intencion: el limite generoso
     * es para el video, y heredarlo arruinaria la carga de quien luego mire.
     */
    public function test_una_foto_enorme_se_rechaza_aunque_el_video_llegue_a_50_mb(): void
    {
        $gorda = UploadedFile::fake()->create('enorme.jpg', 20000, 'image/jpeg');

        $this->actingAs($this->organizador())
            ->post('/api/publications/media', ['archivo' => $gorda])
            ->assertStatus(422);
    }

    public function test_un_ejecutable_no_pasa_por_medio(): void
    {
        $this->actingAs($this->organizador())
            ->post('/api/publications/media', [
                'archivo' => UploadedFile::fake()->create('malo.exe', 20),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('archivo');
    }
}
