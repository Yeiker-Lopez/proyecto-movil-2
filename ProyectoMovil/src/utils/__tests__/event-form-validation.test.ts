import {
  getFirstErrorMessage,
  hasFormErrors,
  validateEventForm,
  type EventFormValues,
} from "@/src/utils/event-form-validation";

/*
 * `validateEventForm` compara contra `new Date()` y no admite inyectar la
 * fecha, asi que las fechas de las pruebas se construyen relativas a hoy en
 * lugar de fijarlas: manana a las 20:00 sigue estando en el futuro se ejecute
 * la suite el dia que se ejecute.
 */
function enDias(dias: number, hora = 20, minuto = 0): Date {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  fecha.setHours(hora, minuto, 0, 0);
  return fecha;
}

function eventoValido(cambios: Partial<EventFormValues> = {}): EventFormValues {
  return {
    name: "Concierto en el Malecon",
    description: "Una noche de musica en vivo frente al mar, con food trucks.",
    category: "Música",
    eventDate: enDias(1),
    startTime: enDias(1, 20, 0),
    endTime: enDias(1, 23, 0),
    location: { latitude: -0.9496, longitude: -80.7297 },
    city: "Manta",
    address: "Malecon Escenico",
    price: "15",
    capacity: "200",
    ...cambios,
  } as EventFormValues;
}

describe("validateEventForm · campos de texto", () => {
  it("acepta un evento completo", () => {
    expect(validateEventForm(eventoValido())).toEqual({});
  });

  it("no acepta un nombre de espacios", () => {
    expect(validateEventForm(eventoValido({ name: "   " })).name).toBe(
      "Escribe el nombre del evento.",
    );
  });

  it("exige un nombre de al menos 3 caracteres", () => {
    expect(validateEventForm(eventoValido({ name: "Ab" })).name).toBeDefined();
    expect(validateEventForm(eventoValido({ name: "Abc" })).name).toBeUndefined();
  });

  it("exige una descripcion de al menos 10 caracteres", () => {
    expect(
      validateEventForm(eventoValido({ description: "Corta" })).description,
    ).toBeDefined();
  });

  it("no da por buena la categoria «Otro» sin concretar", () => {
    // «Otro» es el marcador de la lista: hay que escribir cual.
    expect(validateEventForm(eventoValido({ category: "Otro" })).category)
      .toBeDefined();
  });

  it("exige ciudad y direccion", () => {
    const errores = validateEventForm(eventoValido({ city: "", address: "" }));

    expect(errores.city).toBeDefined();
    expect(errores.address).toBeDefined();
  });

  it("exige marcar la ubicacion en el mapa", () => {
    expect(
      validateEventForm(eventoValido({ location: null })).location,
    ).toBeDefined();
  });
});

describe("validateEventForm · fecha y horario", () => {
  it("rechaza una fecha anterior a hoy", () => {
    expect(
      validateEventForm(
        eventoValido({
          eventDate: enDias(-1),
          startTime: enDias(-1, 20),
          endTime: enDias(-1, 23),
        }),
      ).eventDate,
    ).toBeDefined();
  });

  it("acepta un evento de hoy si la hora aun no ha pasado", () => {
    // El evento de hoy es valido: se compara el dia, no el instante.
    const dentroDeDosHoras = new Date();
    dentroDeDosHoras.setHours(dentroDeDosHoras.getHours() + 2, 0, 0, 0);

    const dentroDeTresHoras = new Date(dentroDeDosHoras);
    dentroDeTresHoras.setHours(dentroDeTresHoras.getHours() + 1);

    // Solo se comprueba si el dia de hoy sigue teniendo margen por delante.
    if (dentroDeTresHoras.getDate() !== new Date().getDate()) {
      return;
    }

    const errores = validateEventForm(
      eventoValido({
        eventDate: new Date(),
        startTime: dentroDeDosHoras,
        endTime: dentroDeTresHoras,
      }),
    );

    expect(errores.eventDate).toBeUndefined();
    expect(errores.schedule).toBeUndefined();
  });

  it("exige que el fin sea posterior al inicio", () => {
    expect(
      validateEventForm(
        eventoValido({ startTime: enDias(1, 23), endTime: enDias(1, 20) }),
      ).schedule,
    ).toBe("La hora de fin debe ser posterior a la hora de inicio.");
  });

  it("rechaza que inicio y fin sean la misma hora", () => {
    expect(
      validateEventForm(
        eventoValido({ startTime: enDias(1, 20), endTime: enDias(1, 20) }),
      ).schedule,
    ).toBeDefined();
  });
});

describe("validateEventForm · precio", () => {
  it("acepta 0 como evento gratuito", () => {
    expect(validateEventForm(eventoValido({ price: "0" })).price).toBeUndefined();
  });

  it("acepta decimales", () => {
    expect(
      validateEventForm(eventoValido({ price: "15.50" })).price,
    ).toBeUndefined();
  });

  it("rechaza un precio vacio o que no es un numero", () => {
    expect(validateEventForm(eventoValido({ price: "" })).price).toBeDefined();
    expect(
      validateEventForm(eventoValido({ price: "gratis" })).price,
    ).toBeDefined();
  });

  it("rechaza un precio negativo", () => {
    expect(validateEventForm(eventoValido({ price: "-5" })).price).toBe(
      "El precio no puede ser negativo.",
    );
  });

  it("respeta el limite de la columna decimal(8,2)", () => {
    expect(
      validateEventForm(eventoValido({ price: "999999.99" })).price,
    ).toBeUndefined();
    expect(
      validateEventForm(eventoValido({ price: "1000000" })).price,
    ).toBeDefined();
  });
});

describe("validateEventForm · capacidad", () => {
  it("rechaza cero, negativos y decimales", () => {
    expect(
      validateEventForm(eventoValido({ capacity: "0" })).capacity,
    ).toBeDefined();
    expect(
      validateEventForm(eventoValido({ capacity: "-10" })).capacity,
    ).toBeDefined();
    expect(
      validateEventForm(eventoValido({ capacity: "10.5" })).capacity,
    ).toBeDefined();
  });

  it("respeta el maximo de 100.000", () => {
    expect(
      validateEventForm(eventoValido({ capacity: "100000" })).capacity,
    ).toBeUndefined();
    expect(
      validateEventForm(eventoValido({ capacity: "100001" })).capacity,
    ).toBeDefined();
  });

  it("al editar, no deja bajar la capacidad por debajo de lo ya vendido", () => {
    const errores = validateEventForm(
      eventoValido({ capacity: "30", minCapacity: 50 }),
    );

    expect(errores.capacity).toContain("50");
  });

  it("permite igualar la capacidad a las entradas vendidas", () => {
    expect(
      validateEventForm(eventoValido({ capacity: "50", minCapacity: 50 }))
        .capacity,
    ).toBeUndefined();
  });
});

describe("hasFormErrors y getFirstErrorMessage", () => {
  it("un formulario valido no tiene errores", () => {
    const errores = validateEventForm(eventoValido());

    expect(hasFormErrors(errores)).toBe(false);
    expect(getFirstErrorMessage(errores)).toBeUndefined();
  });

  it("devuelve el error en el orden en que aparecen los campos", () => {
    // Con varios campos mal, el mensaje que se muestra debe ser el del primer
    // campo del formulario, no uno cualquiera.
    const errores = validateEventForm(
      eventoValido({ name: "", price: "-1", capacity: "0" }),
    );

    expect(hasFormErrors(errores)).toBe(true);
    expect(getFirstErrorMessage(errores)).toBe("Escribe el nombre del evento.");
  });
});
