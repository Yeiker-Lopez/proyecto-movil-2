<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $usuarios = [
            [
                'nombre' => 'Administrador',
                'email' => 'admin@eventosmanta.com',
                'password' => Hash::make('admin123'),
                'role' => User::ROLE_ADMIN,
            ],
            [
                'nombre' => 'Organizador Uno',
                'email' => 'org1@eventosmanta.com',
                'password' => Hash::make('org123'),
                'role' => User::ROLE_ORGANIZADOR,
            ],
            [
                'nombre' => 'Organizador Dos',
                'email' => 'org2@eventosmanta.com',
                'password' => Hash::make('org123'),
                'role' => User::ROLE_ORGANIZADOR,
            ],
            [
                'nombre' => 'Organizador Demo',
                'email' => 'organizador@eventosmanta.com',
                'password' => Hash::make('password123'),
                'role' => User::ROLE_ORGANIZADOR,
            ],
            [
                'nombre' => 'Luis Mendoza',
                'email' => 'luis@email.com',
                'password' => Hash::make('123456'),
                'role' => User::ROLE_CLIENTE,
            ],
            [
                'nombre' => 'Ana Demo',
                'email' => 'ana@email.com',
                'password' => Hash::make('123456'),
                'role' => User::ROLE_CLIENTE,
            ],
            [
                'nombre' => 'Pedro Castro',
                'email' => 'pedro@email.com',
                'password' => Hash::make('123456'),
                'role' => User::ROLE_CLIENTE,
            ],
            [
                'nombre' => 'Cliente Demo',
                'email' => 'cliente@eventosmanta.com',
                'password' => Hash::make('password123'),
                'role' => User::ROLE_CLIENTE,
            ],
        ];

        foreach ($usuarios as $usuario) {
            User::query()->updateOrCreate(
                ['email' => $usuario['email']],
                $usuario,
            );
        }
    }
}
