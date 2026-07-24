<?php

namespace App\Http\Requests;

class FavoriteRequest extends ApiFormRequest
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
            'evento_id' => ['required', 'integer', 'exists:events,id'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'evento_id.required' => 'Selecciona un evento.',
            'evento_id.exists' => 'El evento seleccionado no existe.',
        ];
    }
}
