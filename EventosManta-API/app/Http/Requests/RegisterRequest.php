<?php

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Validation\Rule;

/**
 * Registro bifurcado: cliente u organizador.
 *
 * El campo `perfil` decide que reglas aplican. Los datos del local solo se
 * exigen a quien viene a organizar, para no cargar de fricción al que solo
 * quiere comprar una entrada.
 */
class RegisterRequest extends ApiFormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    private function esOrganizador(): bool
    {
        return $this->input('perfil') === 'organizador';
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $reglas = [
            'perfil' => ['required', Rule::in(['cliente', 'organizador'])],
            'nombre' => ['required', 'string', 'min:2', 'max:200'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            // Cedula ecuatoriana: 10 digitos. Se acepta hasta 13 por si se
            // registra con RUC, que anade el sufijo 001.
            'cedula' => ['required', 'string', 'regex:/^\d{10}(\d{3})?$/', 'unique:users,cedula'],
            'celular' => ['required', 'string', 'regex:/^0?9\d{8}$/'],
            // Mayoria de edad: la compra de entradas implica un contrato y
            // varios eventos del catalogo son solo para adultos.
            'fecha_nacimiento' => ['required', 'date', 'before_or_equal:'.now()->subYears(18)->toDateString()],
            'ciudad' => ['required', 'string', 'min:2', 'max:120'],
            'acepta_terminos' => ['required', 'accepted'],
        ];
        if ($this->esOrganizador()) {
            $reglas['nombre_local'] = ['required', 'string', 'min:2', 'max:150'];
            $reglas['tipo_eventos'] = ['required', 'string', 'min:2', 'max:150'];
            // Antifraude: sin fotos del sitio no se puede validar que exista.
            $reglas['fotos_local'] = ['required', 'array', 'min:1', 'max:5'];
            $reglas['fotos_local.*'] = ['image', 'mimes:jpeg,jpg,png,webp', 'max:5120'];
            // RUC ecuatoriano: 13 digitos terminados en 001. Es lo que permite
            // emitir facturas, asi que sin el no se puede cobrar una entrada.
            $reglas['ruc'] = ['required', 'string', 'regex:/^\d{10}001$/', 'unique:users,ruc'];
            $reglas['direccion_local'] = ['required', 'string', 'min:5', 'max:255'];
            $reglas['web_o_red'] = ['nullable', 'string', 'max:255'];
        }

        return $reglas;
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'perfil.required' => 'Indica si quieres asistir u organizar eventos.',
            'fecha_nacimiento.required' => 'Necesitamos tu fecha de nacimiento.',
            'fecha_nacimiento.before_or_equal' => 'Debes ser mayor de 18 anos para crear una cuenta.',
            'ciudad.required' => 'Dinos en que ciudad estas.',
            'ruc.required' => 'El RUC es obligatorio para poder emitir facturas de tus entradas.',
            'ruc.regex' => 'El RUC son 13 digitos y termina en 001.',
            'ruc.unique' => 'Ya hay una cuenta registrada con ese RUC.',
            'direccion_local.required' => 'Indica la direccion de tu local.',
            'perfil.in' => 'El perfil seleccionado no es válido.',
            'nombre.required' => 'Ingresa tus nombres y apellidos.',
            'nombre.min' => 'El nombre debe tener al menos 2 caracteres.',
            'email.required' => 'Ingresa tu correo electrónico.',
            'email.email' => 'Usa un correo válido.',
            'email.unique' => 'Ya existe una cuenta con ese correo.',
            'password.required' => 'Crea una contraseña para tu cuenta.',
            'password.min' => 'La contraseña debe tener al menos 8 caracteres.',
            'password.confirmed' => 'Las contraseñas no coinciden.',
            'cedula.required' => 'Ingresa tu número de cédula.',
            'cedula.regex' => 'La cédula debe tener 10 dígitos (13 si es RUC).',
            'cedula.unique' => 'Ya existe una cuenta con esa cédula.',
            'celular.required' => 'Ingresa tu número de celular.',
            'celular.regex' => 'El celular debe tener el formato 09XXXXXXXX.',
            'acepta_terminos.accepted' => 'Debes aceptar los términos y condiciones.',
            'nombre_local.required' => 'Ingresa el nombre de tu local o empresa.',
            'tipo_eventos.required' => 'Indica qué tipo de eventos organizas.',
            'fotos_local.required' => 'Sube al menos una fotografía del local o sitio del evento.',
            'fotos_local.max' => 'Puedes subir un máximo de 5 fotografías.',
            'fotos_local.*.image' => 'Cada archivo debe ser una imagen.',
            'fotos_local.*.max' => 'Cada imagen debe pesar menos de 5 MB.',
        ];
    }

    /** Rol que corresponde al perfil elegido. */
    public function rolSolicitado(): string
    {
        return $this->esOrganizador() ? User::ROLE_ORGANIZADOR : User::ROLE_CLIENTE;
    }

    /** Estado inicial: el organizador nace pendiente de revision. */
    public function estadoInicial(): ?string
    {
        return $this->esOrganizador() ? User::ESTADO_PENDIENTE : null;
    }
}
