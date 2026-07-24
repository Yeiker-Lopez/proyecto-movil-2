<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class EventRequest extends ApiFormRequest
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
        $isUpdate = $this->isMethod('PUT') || $this->isMethod('PATCH');

        $required = $isUpdate ? 'sometimes' : 'required';

        return [
            'titulo' => [$required, 'string', 'max:200'],
            'descripcion' => [$required, 'string', 'min:10'],
            'categoria' => [$required, 'string', 'max:80'],
            'fecha' => [$required, 'date', Rule::when(! $isUpdate, 'after_or_equal:today')],
            'hora_inicio' => [$required, 'date_format:H:i'],
            'hora_fin' => [$required, 'date_format:H:i', 'after:hora_inicio'],
            'ciudad' => [$required, 'string', 'max:100'],
            'direccion' => [$required, 'string', 'max:255'],
            'latitud' => ['nullable', 'numeric', 'between:-90,90'],
            'longitud' => ['nullable', 'numeric', 'between:-180,180'],
            'precio' => [$required, 'numeric', 'min:0'],
            'capacidad' => [$required, 'integer', 'min:1', 'max:100000'],
            'destacado' => ['sometimes', 'boolean'],
            'imagen_url' => ['nullable', 'url', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'titulo.required' => 'Ingresa el título del evento.',
            'descripcion.required' => 'Ingresa la descripción del evento.',
            'descripcion.min' => 'La descripción debe tener al menos 10 caracteres.',
            'categoria.required' => 'Selecciona una categoría.',
            'fecha.required' => 'Selecciona la fecha del evento.',
            'fecha.after_or_equal' => 'La fecha del evento no puede ser anterior a hoy.',
            'hora_inicio.required' => 'Indica la hora de inicio.',
            'hora_fin.required' => 'Indica la hora de fin.',
            'hora_fin.after' => 'La hora de fin debe ser posterior a la hora de inicio.',
            'ciudad.required' => 'Indica la ciudad del evento.',
            'direccion.required' => 'Indica la dirección del evento.',
            'precio.required' => 'Indica el precio (0 para eventos gratuitos).',
            'precio.min' => 'El precio no puede ser negativo.',
            'capacidad.required' => 'Indica la capacidad del evento.',
            'capacidad.min' => 'La capacidad debe ser al menos 1.',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function validatedPayload(): array
    {
        $data = $this->validated();

        if (isset($data['hora_inicio']) && strlen($data['hora_inicio']) === 5) {
            $data['hora_inicio'] .= ':00';
        }

        if (isset($data['hora_fin']) && strlen($data['hora_fin']) === 5) {
            $data['hora_fin'] .= ':00';
        }

        return $data;
    }
}
