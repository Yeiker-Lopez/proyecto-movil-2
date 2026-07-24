export type ReviewFormErrors = {
  rating?: string;
  comment?: string;
  form?: string;
};

export type PurchaseFormErrors = {
  quantity?: string;
  availability?: string;
  session?: string;
  form?: string;
};

export function validateReviewForm(rating: number, comment: string): ReviewFormErrors {
  const errors: ReviewFormErrors = {};
  const trimmedComment = comment.trim();

  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    errors.rating = "Selecciona una calificación entre 1 y 5 estrellas.";
  }

  if (!trimmedComment) {
    errors.comment = "Escribe tu opinión sobre el evento.";
  } else if (trimmedComment.length < 5) {
    errors.comment = "El comentario debe tener al menos 5 caracteres.";
  } else if (trimmedComment.length > 400) {
    errors.comment = "El comentario no puede superar 400 caracteres.";
  }

  return errors;
}

export function validatePurchaseForm(input: {
  quantity: number;
  available: number;
  isAuthenticated: boolean;
}): PurchaseFormErrors {
  const errors: PurchaseFormErrors = {};

  if (!input.isAuthenticated) {
    errors.session = "Inicia sesión para comprar entradas.";
    return errors;
  }

  if (input.available <= 0) {
    errors.availability = "Este evento ya no tiene entradas disponibles.";
    return errors;
  }

  if (!Number.isInteger(input.quantity) || input.quantity < 1) {
    errors.quantity = "Selecciona al menos 1 entrada.";
  } else if (input.quantity > input.available) {
    errors.quantity = `Solo quedan ${input.available} entrada${input.available === 1 ? "" : "s"} disponibles.`;
  } else if (input.quantity > 10) {
    errors.quantity = "Puedes comprar hasta 10 entradas por pedido.";
  }

  return errors;
}

export function hasFieldErrors<T extends Record<string, string | undefined>>(errors: T) {
  return Object.values(errors).some(Boolean);
}

export function getFirstErrorMessage<T extends Record<string, string | undefined>>(
  errors: T,
) {
  return Object.values(errors).find(Boolean);
}
