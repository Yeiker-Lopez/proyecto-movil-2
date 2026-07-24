<?php

namespace App\Http\Requests;

class ReviewRequest extends ApiFormRequest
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
            'calificacion' => ['required', 'integer', 'min:1', 'max:5'],
            'comentario' => ['nullable', 'string', 'max:1000'],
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
            'calificacion.required' => 'Indica una calificación de 1 a 5 estrellas.',
            'calificacion.min' => 'La calificación mínima es 1 estrella.',
            'calificacion.max' => 'La calificación máxima es 5 estrellas.',
            'comentario.max' => 'El comentario es demasiado largo.',
        ];
    }
}
