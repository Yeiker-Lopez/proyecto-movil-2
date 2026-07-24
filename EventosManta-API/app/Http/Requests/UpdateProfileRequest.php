<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class UpdateProfileRequest extends ApiFormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $userId = $this->user()?->id;

        return [
            'nombre' => ['required', 'string', 'min:2', 'max:100'],
            'email' => [
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($userId),
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'nombre.required' => 'Ingresa tu nombre completo.',
            'nombre.min' => 'El nombre debe tener al menos 2 caracteres.',
            'email.required' => 'Ingresa tu correo electrónico.',
            'email.email' => 'Usa un correo válido.',
            'email.unique' => 'Ya existe otra cuenta con ese correo.',
        ];
    }
}
