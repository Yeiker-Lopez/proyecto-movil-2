import { OTHER_CATEGORY } from "@/src/utils/event-helpers";
import type { EventLocationValue } from "@/components/event-location-picker";

export type EventFormErrors = {
  name?: string;
  description?: string;
  category?: string;
  eventDate?: string;
  schedule?: string;
  location?: string;
  city?: string;
  address?: string;
  price?: string;
  capacity?: string;
};

export interface EventFormValues {
  name: string;
  description: string;
  category: string;
  eventDate: Date;
  startTime: Date;
  endTime: Date;
  location: EventLocationValue | null;
  city: string;
  address: string;
  price: string;
  capacity: string;
  minCapacity?: number;
}

function startOfDay(date: Date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function combineDateAndTime(date: Date, time: Date) {
  const combined = new Date(date);
  combined.setHours(time.getHours(), time.getMinutes(), 0, 0);
  return combined;
}

export function validateEventForm(values: EventFormValues): EventFormErrors {
  const errors: EventFormErrors = {};
  const name = values.name.trim();
  const description = values.description.trim();
  const category = values.category.trim();
  const city = values.city.trim();
  const address = values.address.trim();
  const priceText = values.price.trim();
  const capacityText = values.capacity.trim();

  if (!name) {
    errors.name = "Escribe el nombre del evento.";
  } else if (name.length < 3) {
    errors.name = "El nombre debe tener al menos 3 caracteres.";
  } else if (name.length > 200) {
    errors.name = "El nombre no puede superar 200 caracteres.";
  }

  if (!description) {
    errors.description = "Agrega una descripción para que los asistentes sepan de qué se trata.";
  } else if (description.length < 10) {
    errors.description = "La descripción debe tener al menos 10 caracteres.";
    // La API no fija maximo para la descripcion (columna `text`); el limite
    // aqui es holgado y solo evita pegar un documento entero por accidente.
  } else if (description.length > 5000) {
    errors.description = "La descripción no puede superar 5000 caracteres.";
  }

  if (!category || category === OTHER_CATEGORY) {
    errors.category = "Selecciona un tipo o escribe uno en “Otro”.";
  } else if (category.length < 2) {
    errors.category = "El tipo de evento debe ser más descriptivo.";
  }

  const today = startOfDay(new Date());
  const selectedDay = startOfDay(values.eventDate);
  if (selectedDay < today) {
    errors.eventDate = "La fecha del evento no puede ser anterior a hoy.";
  }

  const start = combineDateAndTime(values.eventDate, values.startTime);
  const end = combineDateAndTime(values.eventDate, values.endTime);

  if (end <= start) {
    errors.schedule = "La hora de fin debe ser posterior a la hora de inicio.";
  } else if (start < new Date()) {
    errors.schedule = "El horario del evento no puede estar en el pasado.";
  }

  if (!values.location) {
    errors.location = "Marca la ubicación en el mapa o usa “Usar mi ubicación”.";
  }

  if (!city) {
    errors.city = "Indica la ciudad donde se realizará el evento.";
  }

  if (!address) {
    errors.address = "Escribe la dirección o referencia del lugar.";
  }

  if (priceText === "" || Number.isNaN(Number(priceText))) {
    errors.price = "Ingresa un precio válido. Usa 0 si el evento es gratis.";
  } else {
    const price = Number(priceText);
    if (price < 0) {
      errors.price = "El precio no puede ser negativo.";
      // El limite real lo fija la columna decimal(8,2) de la base.
    } else if (price > 999999.99) {
      errors.price = "El precio máximo permitido es $999.999,99.";
    }
  }

  if (capacityText === "" || Number.isNaN(Number(capacityText))) {
    errors.capacity = "Ingresa la capacidad máxima del evento.";
  } else {
    const capacity = Number(capacityText);
    if (!Number.isInteger(capacity) || capacity < 1) {
      errors.capacity = "La capacidad debe ser un número entero mayor a 0.";
    } else if (capacity > 100000) {
      errors.capacity = "La capacidad máxima permitida es 100.000 personas.";
    } else if (values.minCapacity != null && capacity < values.minCapacity) {
      errors.capacity = `La capacidad no puede ser menor a ${values.minCapacity} (entradas ya vendidas).`;
    }
  }

  return errors;
}

export function hasFormErrors(errors: EventFormErrors) {
  return Object.keys(errors).length > 0;
}

export function getFirstErrorMessage(errors: EventFormErrors) {
  return (
    errors.name ??
    errors.description ??
    errors.category ??
    errors.eventDate ??
    errors.schedule ??
    errors.location ??
    errors.city ??
    errors.address ??
    errors.price ??
    errors.capacity
  );
}
