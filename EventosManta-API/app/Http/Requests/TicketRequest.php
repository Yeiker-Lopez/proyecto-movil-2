<?php

namespace App\Http\Requests;

class TicketRequest extends ApiFormRequest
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
            'cantidad' => ['required', 'integer', 'min:1', 'max:10'],
            'zona' => ['nullable', 'string', 'max:80'],
            'titular' => ['nullable', 'string', 'max:100'],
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
            'cantidad.required' => 'Indica la cantidad de entradas.',
            'cantidad.min' => 'Debes comprar al menos 1 entrada.',
            'cantidad.max' => 'Puedes comprar hasta 10 entradas por pedido.',
            'titular.max' => 'El nombre del titular es demasiado largo.',
        ];
    }
}
