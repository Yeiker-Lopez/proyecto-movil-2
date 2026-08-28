import {
  EDAD_MINIMA,
  edadEnAnos,
  MIN_PASSWORD_LENGTH,
  validateLoginForm,
  validateRegisterForm,
  type RegisterFormValues,
} from "@/src/utils/auth-form-validation";

/** Registro de cliente valido; cada prueba estropea solo el campo que mira. */
function clienteValido(
  cambios: Partial<RegisterFormValues> = {},
): RegisterFormValues {
  return {
    profile: "cliente",
    name: "Angel Jaramillo",
    email: "angel@eventosmanta.com",
    password: "contrasena123",
    confirmPassword: "contrasena123",
    cedula: "1312345678",
    celular: "0991234567",
    birthDate: fechaDeNacimientoParaEdad(25),
    city: "Manta",
    acceptedTerms: true,
    venueName: "",
    eventTypes: "",
    ruc: "",
    venueAddress: "",
    venueLink: "",
    venuePhotos: [],
    ...cambios,
  };
}

function organizadorValido(
  cambios: Partial<RegisterFormValues> = {},
): RegisterFormValues {
  return clienteValido({
    profile: "organizador",
    venueName: "Malecon Escenico",
    eventTypes: "Conciertos y ferias",
    ruc: "1312345678001",
    venueAddress: "Malecon Escenico, Manta",
    venuePhotos: ["file:///local-1.jpg"],
    ...cambios,
  });
}

/*
 * `validateRegisterForm` llama a `edadEnAnos` sin inyectarle la fecha, asi que
 * usa el dia real. Las fechas de nacimiento se calculan relativas a hoy para
 * que la prueba no caduque; `edadEnAnos` se cubre aparte con fechas fijas.
 */
function fechaDeNacimientoParaEdad(anos: number, diasExtra = 0): string {
  const hoy = new Date();
  const fecha = new Date(
    hoy.getFullYear() - anos,
    hoy.getMonth(),
    hoy.getDate() + diasExtra,
  );
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");

  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

describe("edadEnAnos", () => {
  const HOY = new Date(2026, 7, 28); // 28 de agosto de 2026

  it("cuenta los anos cumplidos", () => {
    expect(edadEnAnos("2000-08-28", HOY)).toBe(26);
  });

  it("el mismo dia del cumpleanos ya cuenta", () => {
    expect(edadEnAnos("2008-08-28", HOY)).toBe(18);
  });

  it("un dia antes del cumpleanos todavia no", () => {
    // Nacio el 29 de agosto: hoy, dia 28, aun tiene 17.
    expect(edadEnAnos("2008-08-29", HOY)).toBe(17);
  });

  it("no basta con restar los anos: cumplir en diciembre no cuenta en agosto", () => {
    expect(edadEnAnos("2008-12-01", HOY)).toBe(17);
  });

  it("un mes anterior en el mismo ano ya cuenta", () => {
    expect(edadEnAnos("2008-01-15", HOY)).toBe(18);
  });
});

describe("validateLoginForm", () => {
  it("acepta unas credenciales con forma valida", () => {
    expect(validateLoginForm("angel@eventosmanta.com", "password123")).toEqual(
      {},
    );
  });

  it("exige el correo y la contrasena", () => {
    const errores = validateLoginForm("", "");

    expect(errores.email).toBeDefined();
    expect(errores.password).toBeDefined();
  });

  it("no da por bueno un correo sin arroba ni dominio", () => {
    expect(validateLoginForm("angel", "password123").email).toBeDefined();
    expect(validateLoginForm("angel@", "password123").email).toBeDefined();
    expect(validateLoginForm("angel@correo", "password123").email).toBeDefined();
  });

  it("no cuenta los espacios como contrasena", () => {
    expect(validateLoginForm("angel@eventosmanta.com", "     ").password).toBe(
      "Ingresa tu contraseña.",
    );
  });
});

describe("validateRegisterForm · cliente", () => {
  it("acepta un registro completo", () => {
    expect(validateRegisterForm(clienteValido())).toEqual({});
  });

  it("rechaza a un menor de edad", () => {
    const errores = validateRegisterForm(
      clienteValido({ birthDate: fechaDeNacimientoParaEdad(17) }),
    );

    expect(errores.birthDate).toContain(String(EDAD_MINIMA));
  });

  it("acepta a quien cumple la edad minima justo hoy", () => {
    const errores = validateRegisterForm(
      clienteValido({ birthDate: fechaDeNacimientoParaEdad(EDAD_MINIMA) }),
    );

    expect(errores.birthDate).toBeUndefined();
  });

  it("rechaza a quien la cumple manana", () => {
    const errores = validateRegisterForm(
      clienteValido({
        birthDate: fechaDeNacimientoParaEdad(EDAD_MINIMA, 1),
      }),
    );

    expect(errores.birthDate).toBeDefined();
  });

  it("exige que las contrasenas coincidan", () => {
    const errores = validateRegisterForm(
      clienteValido({ confirmPassword: "otracosa123" }),
    );

    expect(errores.confirmPassword).toBe("Las contraseñas no coinciden.");
  });

  it("exige la longitud minima de contrasena", () => {
    const corta = "a".repeat(MIN_PASSWORD_LENGTH - 1);
    const errores = validateRegisterForm(
      clienteValido({ password: corta, confirmPassword: corta }),
    );

    expect(errores.password).toContain(String(MIN_PASSWORD_LENGTH));
  });

  it("acepta la cedula de 10 digitos y el RUC de 13", () => {
    expect(
      validateRegisterForm(clienteValido({ cedula: "1312345678" })).cedula,
    ).toBeUndefined();
    expect(
      validateRegisterForm(clienteValido({ cedula: "1312345678001" })).cedula,
    ).toBeUndefined();
  });

  it("rechaza una cedula con letras o de longitud intermedia", () => {
    expect(
      validateRegisterForm(clienteValido({ cedula: "13123456AB" })).cedula,
    ).toBeDefined();
    expect(
      validateRegisterForm(clienteValido({ cedula: "13123456789" })).cedula,
    ).toBeDefined();
  });

  it("acepta el celular con y sin el cero inicial", () => {
    expect(
      validateRegisterForm(clienteValido({ celular: "0991234567" })).celular,
    ).toBeUndefined();
    expect(
      validateRegisterForm(clienteValido({ celular: "991234567" })).celular,
    ).toBeUndefined();
  });

  it("ignora los espacios al validar el celular", () => {
    expect(
      validateRegisterForm(clienteValido({ celular: "099 123 4567" })).celular,
    ).toBeUndefined();
  });

  it("rechaza un celular que no empieza por nueve", () => {
    expect(
      validateRegisterForm(clienteValido({ celular: "0521234567" })).celular,
    ).toBeDefined();
  });

  it("exige aceptar los terminos", () => {
    expect(
      validateRegisterForm(clienteValido({ acceptedTerms: false }))
        .acceptedTerms,
    ).toBeDefined();
  });

  it("no pide al cliente los datos del organizador", () => {
    // Van vacios en `clienteValido`; si se exigieran, nadie podria registrarse
    // como cliente.
    const errores = validateRegisterForm(clienteValido());

    expect(errores.venueName).toBeUndefined();
    expect(errores.ruc).toBeUndefined();
    expect(errores.venuePhotos).toBeUndefined();
  });
});

describe("validateRegisterForm · organizador", () => {
  it("acepta un registro completo", () => {
    expect(validateRegisterForm(organizadorValido())).toEqual({});
  });

  it("exige nombre del local, tipo de eventos y direccion", () => {
    const errores = validateRegisterForm(
      organizadorValido({ venueName: "", eventTypes: "", venueAddress: "" }),
    );

    expect(errores.venueName).toBeDefined();
    expect(errores.eventTypes).toBeDefined();
    expect(errores.venueAddress).toBeDefined();
  });

  it("exige un RUC de 13 digitos terminado en 001", () => {
    expect(
      validateRegisterForm(organizadorValido({ ruc: "1312345678002" })).ruc,
    ).toBeDefined();
    expect(
      validateRegisterForm(organizadorValido({ ruc: "1312345678" })).ruc,
    ).toBeDefined();
    expect(
      validateRegisterForm(organizadorValido({ ruc: "1312345678001" })).ruc,
    ).toBeUndefined();
  });

  it("pide al menos una foto del local y como mucho cinco", () => {
    expect(
      validateRegisterForm(organizadorValido({ venuePhotos: [] })).venuePhotos,
    ).toBeDefined();

    const seisFotos = Array.from({ length: 6 }, (_, i) => `file:///f${i}.jpg`);
    expect(
      validateRegisterForm(organizadorValido({ venuePhotos: seisFotos }))
        .venuePhotos,
    ).toBeDefined();

    const cincoFotos = seisFotos.slice(0, 5);
    expect(
      validateRegisterForm(organizadorValido({ venuePhotos: cincoFotos }))
        .venuePhotos,
    ).toBeUndefined();
  });

  it("el enlace del local es opcional", () => {
    expect(
      validateRegisterForm(organizadorValido({ venueLink: "" })).venueLink,
    ).toBeUndefined();
  });
});
