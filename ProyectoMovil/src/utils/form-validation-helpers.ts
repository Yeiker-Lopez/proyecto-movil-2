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

  /*
   * El comentario es **opcional**, igual que en la API (`nullable`, max 1000).
   *
   * Antes era obligatorio con un minimo de cinco caracteres, de modo que no se
   * podia valorar un evento solo con estrellas aunque el servidor si lo
   * aceptara: el cliente rechazaba envios perfectamente validos.
   */
  if (trimmedComment && trimmedComment.length > 1000) {
    errors.comment = "El comentario no puede superar 1000 caracteres.";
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
