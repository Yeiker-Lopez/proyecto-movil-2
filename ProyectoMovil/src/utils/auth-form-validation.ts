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
  form?: string;
};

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

export function validateRegisterForm(
  name: string,
  email: string,
  password: string,
  confirmPassword: string,
): RegisterFormErrors {
  const errors: RegisterFormErrors = {};
  const trimmedName = name.trim();
  const trimmedEmail = email.trim().toLowerCase();
  const trimmedPassword = password.trim();
  const trimmedConfirm = confirmPassword.trim();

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

  if (!trimmedPassword) {
    errors.password = "Crea una contraseña para tu cuenta.";
  } else if (trimmedPassword.length < 6) {
    errors.password = "La contraseña debe tener al menos 6 caracteres.";
  }

  if (!trimmedConfirm) {
    errors.confirmPassword = "Confirma tu contraseña.";
  } else if (trimmedPassword !== trimmedConfirm) {
    errors.confirmPassword = "Las contraseñas no coinciden.";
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

export function hasFieldErrors<T extends Record<string, string | undefined>>(errors: T) {
  return Object.values(errors).some(Boolean);
}
