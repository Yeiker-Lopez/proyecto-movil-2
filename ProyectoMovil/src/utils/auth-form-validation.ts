const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type LoginFormErrors = {
  email?: string;
  password?: string;
  form?: string;
};

export type RegisterFormErrors = {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  cedula?: string;
  celular?: string;
  birthDate?: string;
  city?: string;
  acceptedTerms?: string;
  venueName?: string;
  eventTypes?: string;
  ruc?: string;
  venueAddress?: string;
  venueLink?: string;
  venuePhotos?: string;
  form?: string;
};

/**
 * Cedula ecuatoriana: 10 digitos, o 13 si es RUC.
 * Celular: 09XXXXXXXX, con el cero inicial opcional.
 *
 * Ambos patrones son los mismos que aplica `RegisterRequest` en la API. El
 * cliente valida para responder al instante, nunca con reglas mas estrictas.
 */
const CEDULA_REGEX = /^\d{10}(\d{3})?$/;
const CELULAR_REGEX = /^0?9\d{8}$/;

/** RUC ecuatoriano: 13 digitos que terminan en 001. */
const RUC_REGEX = /^\d{10}001$/;

/** Fecha en formato `YYYY-MM-DD`. */
const FECHA_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** La API exige mayoria de edad para crear una cuenta. */
export const EDAD_MINIMA = 18;

/** La contraseña minima la fija la API en 8 caracteres. */
export const MIN_PASSWORD_LENGTH = 8;

export type ProfileFormErrors = {
  name?: string;
  email?: string;
  form?: string;
};

export function validateLoginForm(email: string, password: string): LoginFormErrors {
  const errors: LoginFormErrors = {};
  const trimmedEmail = email.trim();
  const trimmedPassword = password.trim();

  if (!trimmedEmail) {
    errors.email = "Ingresa tu correo electrónico.";
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = "Usa un correo válido, por ejemplo tu@email.com.";
  }

  if (!trimmedPassword) {
    errors.password = "Ingresa tu contraseña.";
  } else if (trimmedPassword.length < 6) {
    errors.password = "La contraseña debe tener al menos 6 caracteres.";
  }

  return errors;
}

/** Datos que valida el formulario de registro, en cualquiera de sus dos formas. */
export interface RegisterFormValues {
  profile: "cliente" | "organizador";
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  cedula: string;
  celular: string;
  birthDate: string;
  city: string;
  acceptedTerms: boolean;
  venueName: string;
  eventTypes: string;
  ruc: string;
  venueAddress: string;
  venueLink: string;
  venuePhotos: string[];
}

/**
 * Anos cumplidos a dia de hoy.
 *
 * Se compara mes y dia, no solo el ano: quien nacio en diciembre de hace
 * dieciocho anos todavia no los ha cumplido.
 */
export function edadEnAnos(fechaISO: string, hoy: Date = new Date()): number {
  const [ano, mes, dia] = fechaISO.split("-").map(Number);
  let edad = hoy.getFullYear() - ano;

  const cumpleEsteAno =
    hoy.getMonth() + 1 > mes || (hoy.getMonth() + 1 === mes && hoy.getDate() >= dia);

  if (!cumpleEsteAno) {
    edad -= 1;
  }

  return edad;
}

export function validateRegisterForm(
  values: RegisterFormValues,
): RegisterFormErrors {
  const errors: RegisterFormErrors = {};
  const trimmedName = values.name.trim();
  const trimmedEmail = values.email.trim().toLowerCase();
  const trimmedPassword = values.password.trim();
  const trimmedConfirm = values.confirmPassword.trim();
  const trimmedCedula = values.cedula.trim();
  const trimmedCelular = values.celular.trim().replace(/\s/g, "");

  if (!trimmedName) {
    errors.name = "Ingresa tus nombres y apellidos.";
  } else if (trimmedName.length < 2) {
    errors.name = "El nombre debe tener al menos 2 caracteres.";
  } else if (trimmedName.length > 200) {
    errors.name = "El nombre no puede superar 200 caracteres.";
  }

  if (!trimmedEmail) {
    errors.email = "Ingresa tu correo electrónico.";
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = "Usa un correo válido, por ejemplo tu@email.com.";
  }

  if (!trimmedPassword) {
    errors.password = "Crea una contraseña para tu cuenta.";
  } else if (trimmedPassword.length < MIN_PASSWORD_LENGTH) {
    errors.password = `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }

  if (!trimmedConfirm) {
    errors.confirmPassword = "Confirma tu contraseña.";
  } else if (trimmedPassword !== trimmedConfirm) {
    errors.confirmPassword = "Las contraseñas no coinciden.";
  }

  if (!trimmedCedula) {
    errors.cedula = "Ingresa tu número de cédula.";
  } else if (!CEDULA_REGEX.test(trimmedCedula)) {
    errors.cedula = "La cédula debe tener 10 dígitos (13 si es RUC).";
  }

  if (!trimmedCelular) {
    errors.celular = "Ingresa tu número de celular.";
  } else if (!CELULAR_REGEX.test(trimmedCelular)) {
    errors.celular = "El celular debe tener el formato 09XXXXXXXX.";
  }

  if (!values.acceptedTerms) {
    errors.acceptedTerms = "Debes aceptar los términos y condiciones.";
  }

  if (!values.birthDate) {
    errors.birthDate = "Selecciona tu fecha de nacimiento.";
  } else if (!FECHA_REGEX.test(values.birthDate)) {
    errors.birthDate = "La fecha no tiene un formato válido.";
  } else if (edadEnAnos(values.birthDate) < EDAD_MINIMA) {
    errors.birthDate = `Debes tener al menos ${EDAD_MINIMA} años para crear una cuenta.`;
  }

  if (!values.city.trim()) {
    errors.city = "Indica tu ciudad.";
  } else if (values.city.trim().length < 2) {
    errors.city = "El nombre de la ciudad es demasiado corto.";
  }

  if (values.profile === "organizador") {
    if (!values.venueName.trim()) {
      errors.venueName = "Ingresa el nombre de tu local o empresa.";
    }
    if (!values.eventTypes.trim()) {
      errors.eventTypes = "Indica qué tipo de eventos organizas.";
    }
    if (!values.ruc.trim()) {
      errors.ruc = "El RUC es obligatorio para facturar tus entradas.";
    } else if (!RUC_REGEX.test(values.ruc.trim())) {
      errors.ruc = "El RUC son 13 dígitos y termina en 001.";
    }
    if (!values.venueAddress.trim()) {
      errors.venueAddress = "Indica la dirección de tu local.";
    } else if (values.venueAddress.trim().length < 5) {
      errors.venueAddress = "La dirección es demasiado corta.";
    }
    if (values.venuePhotos.length === 0) {
      errors.venuePhotos =
        "Sube al menos una fotografía del local o sitio del evento.";
    } else if (values.venuePhotos.length > 5) {
      errors.venuePhotos = "Puedes subir un máximo de 5 fotografías.";
    }
  }

  return errors;
}

export function validateProfileForm(name: string, email: string): ProfileFormErrors {
  const errors: ProfileFormErrors = {};
  const trimmedName = name.trim();
  const trimmedEmail = email.trim().toLowerCase();

  if (!trimmedName) {
    errors.name = "Ingresa tu nombre completo.";
  } else if (trimmedName.length < 2) {
    errors.name = "El nombre debe tener al menos 2 caracteres.";
  } else if (trimmedName.length > 80) {
    errors.name = "El nombre no puede superar 80 caracteres.";
  }

  if (!trimmedEmail) {
    errors.email = "Ingresa tu correo electrónico.";
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = "Usa un correo válido, por ejemplo tu@email.com.";
  }

  return errors;
}
