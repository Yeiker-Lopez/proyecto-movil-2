import {
  dateFilterToParam,
  formatStorageDate,
  matchesDateFilter,
  paramToDateFilter,
  paramToPriceFilter,
  priceFilterToParam,
} from "@/src/utils/event-helpers";

/*
 * Fechas de referencia fijas: `matchesDateFilter` acepta `today` por parametro
 * precisamente para que las pruebas no dependan del dia en que se ejecuten.
 *
 * El constructor con numeros —no `new Date("2026-08-26")`— construye la fecha
 * en el huso local. La cadena ISO se interpretaria como UTC y en Ecuador
 * (UTC-5) caeria en el dia anterior, que es justo el error que estas funciones
 * evitan.
 */
const MIERCOLES = new Date(2026, 7, 26); // miercoles 26 de agosto de 2026
const LUNES = new Date(2026, 7, 24);
const DOMINGO = new Date(2026, 7, 30);

describe("formatStorageDate", () => {
  it("da la fecha del huso local, no la de UTC", () => {
    // A las 20:00 en Ecuador (UTC-5) ya es el dia siguiente en UTC. Con
    // toISOString() esta fecha se guardaria como el 27.
    const nocheDelVeintiseis = new Date(2026, 7, 26, 20, 30);

    expect(formatStorageDate(nocheDelVeintiseis)).toBe("2026-08-26");
  });

  it("rellena mes y dia con cero a la izquierda", () => {
    expect(formatStorageDate(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});

describe("matchesDateFilter", () => {
  it("sin filtro deja pasar cualquier fecha", () => {
    expect(matchesDateFilter("2020-01-01", null, MIERCOLES)).toBe(true);
    expect(matchesDateFilter("2030-12-31", null, MIERCOLES)).toBe(true);
  });

  describe("Hoy", () => {
    it("acepta solo la fecha del dia", () => {
      expect(matchesDateFilter("2026-08-26", "Hoy", MIERCOLES)).toBe(true);
    });

    it("descarta el dia anterior y el siguiente", () => {
      expect(matchesDateFilter("2026-08-25", "Hoy", MIERCOLES)).toBe(false);
      expect(matchesDateFilter("2026-08-27", "Hoy", MIERCOLES)).toBe(false);
    });
  });

  describe("Esta semana", () => {
    it("incluye los extremos: la semana va de lunes a domingo", () => {
      // De lunes a domingo, como el startOfWeek() de Carbon que usa la API.
      expect(matchesDateFilter("2026-08-24", "Esta semana", MIERCOLES)).toBe(
        true,
      );
      expect(matchesDateFilter("2026-08-30", "Esta semana", MIERCOLES)).toBe(
        true,
      );
    });

    it("descarta el domingo anterior y el lunes siguiente", () => {
      expect(matchesDateFilter("2026-08-23", "Esta semana", MIERCOLES)).toBe(
        false,
      );
      expect(matchesDateFilter("2026-08-31", "Esta semana", MIERCOLES)).toBe(
        false,
      );
    });

    it("calcula la misma semana estando en el lunes o en el domingo", () => {
      // El caso que rompe si la semana se calcula con getDay() sin corregir:
      // en JavaScript el domingo es 0, asi que un domingo caeria en la semana
      // siguiente y el rango saldria desplazado.
      for (const referencia of [LUNES, MIERCOLES, DOMINGO]) {
        expect(matchesDateFilter("2026-08-24", "Esta semana", referencia)).toBe(
          true,
        );
        expect(matchesDateFilter("2026-08-30", "Esta semana", referencia)).toBe(
          true,
        );
        expect(matchesDateFilter("2026-08-31", "Esta semana", referencia)).toBe(
          false,
        );
      }
    });

    it("cruza el cambio de mes", () => {
      const martesUnoDeSeptiembre = new Date(2026, 8, 1);

      expect(
        matchesDateFilter("2026-08-31", "Esta semana", martesUnoDeSeptiembre),
      ).toBe(true);
      expect(
        matchesDateFilter("2026-09-06", "Esta semana", martesUnoDeSeptiembre),
      ).toBe(true);
    });
  });

  describe("Este mes", () => {
    it("acepta cualquier dia del mismo mes", () => {
      expect(matchesDateFilter("2026-08-01", "Este mes", MIERCOLES)).toBe(true);
      expect(matchesDateFilter("2026-08-31", "Este mes", MIERCOLES)).toBe(true);
    });

    it("descarta el mismo dia de otro mes y del mismo mes de otro ano", () => {
      expect(matchesDateFilter("2026-09-26", "Este mes", MIERCOLES)).toBe(false);
      expect(matchesDateFilter("2025-08-26", "Este mes", MIERCOLES)).toBe(false);
    });
  });
});

describe("conversion de filtros a parametros de la API", () => {
  it("va y vuelve sin perder el filtro de fecha", () => {
    for (const filtro of ["Hoy", "Esta semana", "Este mes"] as const) {
      const parametro = dateFilterToParam(filtro);

      expect(parametro).toBeDefined();
      expect(paramToDateFilter(parametro)).toBe(filtro);
    }
  });

  it("va y vuelve sin perder el filtro de precio", () => {
    for (const filtro of ["Gratis", "De pago"] as const) {
      const parametro = priceFilterToParam(filtro);

      expect(parametro).toBeDefined();
      expect(paramToPriceFilter(parametro)).toBe(filtro);
    }
  });

  it("sin filtro no envia parametro", () => {
    expect(dateFilterToParam(null)).toBeUndefined();
    expect(priceFilterToParam(null)).toBeUndefined();
  });

  it("un parametro desconocido no se convierte en un filtro cualquiera", () => {
    // Las pantallas leen estos valores de la URL, que puede traer cualquier
    // cosa: debe quedar sin filtro, no caer en el primero de la lista.
    expect(paramToDateFilter("manana")).toBeNull();
    expect(paramToDateFilter(undefined)).toBeNull();
    expect(paramToPriceFilter("regalado")).toBeNull();
  });
});
