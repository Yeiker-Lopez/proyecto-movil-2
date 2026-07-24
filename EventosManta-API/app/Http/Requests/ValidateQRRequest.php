<?php

namespace App\Http\Requests;

class ValidateQRRequest extends ApiFormRequest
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
        return [
            'codigo_unico' => ['required', 'string', 'max:50'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'codigo_unico.required' => 'Ingresa o escanea el código QR de la entrada.',
        ];
    }
}
