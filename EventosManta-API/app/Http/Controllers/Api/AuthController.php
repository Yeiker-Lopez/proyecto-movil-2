<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Requests\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AuthController extends Controller
{
    /**
     * Registro bifurcado: cliente u organizador.
     *
     * El organizador se crea con rol `organizador` pero en estado `pendiente`:
     * puede comprar entradas como cualquier cliente desde el primer momento,
     * y solo publicar queda bloqueado hasta que un administrador revise las
     * fotos de su local.
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        $rol = $request->rolSolicitado();
        $estado = $request->estadoInicial();
        $datos = [
            'nombre' => $request->string('nombre')->trim()->value(),
            'email' => $request->string('email')->trim()->lower()->value(),
            'password' => $request->string('password')->value(),
            'role' => $rol,
            'cedula' => $request->string('cedula')->trim()->value(),
            'celular' => $request->string('celular')->trim()->value(),
            'fecha_nacimiento' => $request->date('fecha_nacimiento'),
            'ciudad' => $request->string('ciudad')->trim()->value(),
            'terminos_aceptados_at' => now(),
            'estado_organizador' => $estado,
        ];
        if ($rol === User::ROLE_ORGANIZADOR) {
            $datos['nombre_local'] = $request->string('nombre_local')->trim()->value();
            $datos['tipo_eventos'] = $request->string('tipo_eventos')->trim()->value();
            $datos['ruc'] = $request->string('ruc')->trim()->value();
            $datos['direccion_local'] = $request->string('direccion_local')->trim()->value();
            // Opcional: se guarda null en vez de cadena vacia para que la
            // ausencia del dato se distinga de un valor en blanco.
            $datos['web_o_red'] = $request->filled('web_o_red')
                ? $request->string('web_o_red')->trim()->value()
                : null;
            $datos['fotos_local'] = $this->guardarFotosLocal($request);
        }
        $user = User::query()->create($datos);
        $token = $user->createToken('eventosmanta-mobile')->plainTextToken;
        $mensaje = $estado === User::ESTADO_PENDIENTE
            ? 'Cuenta creada. Revisaremos los datos de tu local antes de habilitarte para publicar eventos.'
            : 'Cuenta creada correctamente.';

        return ApiResponse::success([
            'user' => new UserResource($user),
            'token' => $token,
        ], $mensaje, 201);
    }

    /**
     * Guarda las fotografias del local y devuelve sus rutas.
     *
     * @return list<string>
     */
    private function guardarFotosLocal(RegisterRequest $request): array
    {
        $rutas = [];
        foreach ($request->file('fotos_local', []) as $foto) {
            $rutas[] = $foto->store('locales', 'public');
        }

        return $rutas;
    }

    /**
     * Inicio de sesión con email y contraseña.
     */
    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = [
            'email' => $request->string('email')->trim()->lower()->value(),
            'password' => $request->string('password')->value(),
        ];
        if (! Auth::attempt($credentials)) {
            return ApiResponse::error(
                'Correo o contraseña incorrectos.',
                status: 401,
            );
        }

        /** @var User $user */
        $user = Auth::user();

        // Un dispositivo, un token: cada inicio de sesion revoca el anterior.
        // Antes se acumulaban sin limite y ninguno caducaba.
        $user->tokens()->where('name', 'eventosmanta-mobile')->delete();
        $token = $user->createToken('eventosmanta-mobile')->plainTextToken;

        return ApiResponse::success([
            'user' => new UserResource($user),
            'token' => $token,
            'role' => $user->role,
        ], 'Sesión iniciada correctamente.');
    }

    /**
     * Cierra la sesión revocando el token actual.
     */
    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return ApiResponse::success(
            message: 'Sesión cerrada correctamente.',
        );
    }

    /**
     * Devuelve el usuario autenticado.
     */
    public function me(Request $request): JsonResponse
    {
        return ApiResponse::success([
            'user' => new UserResource($request->user()),
        ]);
    }

    /**
     * Actualiza nombre y correo del usuario autenticado.
     */
    public function updateProfile(UpdateProfileRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $user->update([
            'nombre' => $request->string('nombre')->trim()->value(),
            'email' => $request->string('email')->trim()->lower()->value(),
        ]);

        return ApiResponse::success([
            'user' => new UserResource($user->fresh()),
        ], 'Perfil actualizado correctamente.');
    }
}
