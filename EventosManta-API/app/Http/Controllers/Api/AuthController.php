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
     * Registro de clientes (role siempre forzado a cliente).
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        $user = User::query()->create([
            'nombre' => $request->string('nombre')->trim()->value(),
            'email' => $request->string('email')->trim()->lower()->value(),
            'password' => $request->string('password')->value(),
            'role' => User::ROLE_CLIENTE,
        ]);

        $token = $user->createToken('eventosmanta-mobile')->plainTextToken;

        return ApiResponse::success([
            'user' => new UserResource($user),
            'token' => $token,
        ], 'Cuenta creada correctamente.', 201);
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
