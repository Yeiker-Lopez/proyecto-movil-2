import { apiGet } from "@/src/services/api-client";
import type { ApiEvent } from "@/src/services/api-mappers";
import {
  getAllMyEvents,
  getEventsPage,
  getMyEvents,
} from "@/src/services/events-service";

/*
 * Se simula el cliente HTTP, no `fetch`: lo que interesa comprobar es que el
 * servicio pide la direccion correcta y entiende la respuesta, no como viaja.
 *
 * `buildEventsQuery` no se exporta, asi que los filtros se verifican por su
 * efecto observable: la URL con la que se llama a `apiGet`.
 *
 * Las llamadas van despues de los imports por legibilidad; Babel las eleva por
 * encima de ellos.
 */
jest.mock("@/src/services/api-client", () => ({
  apiGet: jest.fn(),
  apiPost: jest.fn(),
  apiPut: jest.fn(),
  apiDelete: jest.fn(),
  apiUpload: jest.fn(),
}));

jest.mock("@/src/config/api", () => ({
  API_BASE_URL: "http://192.168.100.130:8000/api",
}));

const apiGetSimulado = apiGet as jest.MockedFunction<typeof apiGet>;

function apiEvent(id: number): ApiEvent {
  return {
    id,
    titulo: `Evento ${id}`,
    descripcion: "Descripcion del evento.",
    categoria: "Música",
    fecha: "2026-09-15",
    ciudad: "Manta",
    direccion: "Malecon Escenico",
    precio: 10,
    capacidad: 100,
    organizador_id: 3,
  };
}

/** Respuesta con la forma que devuelve la API: eventos y metadatos. */
function respuesta(eventos: number[], pagina = 1, ultima = 1, total?: number) {
  return {
    data: {
      events: eventos.map(apiEvent),
      pagination: {
        current_page: pagina,
        last_page: ultima,
        total: total ?? eventos.length,
      },
    },
  };
}

/** La URL con la que se llamo a apiGet en la enesima llamada. */
function urlPedida(llamada = 0): string {
  return apiGetSimulado.mock.calls[llamada][0] as string;
}

beforeEach(() => {
  apiGetSimulado.mockReset();
});

describe("getEventsPage · construccion de la peticion", () => {
  it("sin filtros pide la lista pelada", async () => {
    apiGetSimulado.mockResolvedValue(respuesta([1]));

    await getEventsPage();

    expect(urlPedida()).toBe("/events");
  });

  it("no envia la primera pagina como parametro", async () => {
    apiGetSimulado.mockResolvedValue(respuesta([1]));

    await getEventsPage({}, 1);

    expect(urlPedida()).not.toContain("page=");
  });

  it("envia la pagina a partir de la segunda", async () => {
    apiGetSimulado.mockResolvedValue(respuesta([1], 3));

    await getEventsPage({}, 3);

    expect(urlPedida()).toContain("page=3");
  });

  it("traduce cada filtro al parametro que espera la API", async () => {
    apiGetSimulado.mockResolvedValue(respuesta([1]));

    await getEventsPage({
      q: "rock",
      categoria: "Música",
      precio: "gratis",
      fecha: "hoy",
      incluirPasados: true,
      orden: "populares",
      perPage: 50,
      destacados: true,
    });

    const url = urlPedida();

    expect(url).toContain("q=rock");
    expect(url).toContain("precio=gratis");
    expect(url).toContain("fecha=hoy");
    expect(url).toContain("incluir_pasados=1");
    expect(url).toContain("orden=populares");
    expect(url).toContain("per_page=50");
    expect(url).toContain("destacados=1");
  });

  it("codifica los acentos y los espacios de la busqueda", async () => {
    apiGetSimulado.mockResolvedValue(respuesta([1]));

    await getEventsPage({ q: "música en vivo" });

    // Sin codificar, un acento o un espacio en la busqueda rompen la URL.
    expect(urlPedida()).not.toContain(" ");

    // Se lee con URLSearchParams y no con decodeURIComponent porque los
    // espacios viajan como `+`, que es valido en una query y que Laravel
    // decodifica, pero que decodeURIComponent no revierte.
    const query = new URLSearchParams(urlPedida().split("?")[1]);

    expect(query.get("q")).toBe("música en vivo");
  });

  it("recorta los espacios de la busqueda y omite la que queda vacia", async () => {
    apiGetSimulado.mockResolvedValue(respuesta([1]));

    await getEventsPage({ q: "   " });

    expect(urlPedida()).toBe("/events");
  });

  it("no envia los filtros que no se han puesto", async () => {
    apiGetSimulado.mockResolvedValue(respuesta([1]));

    await getEventsPage({ q: "rock" });

    const url = urlPedida();

    expect(url).not.toContain("categoria=");
    expect(url).not.toContain("incluir_pasados");
    expect(url).not.toContain("destacados");
  });

  it("sin incluirPasados no lo manda: la API oculta lo ya celebrado", async () => {
    apiGetSimulado.mockResolvedValue(respuesta([1]));

    await getEventsPage({ incluirPasados: false });

    expect(urlPedida()).not.toContain("incluir_pasados");
  });
});

describe("getEventsPage · lectura de la respuesta", () => {
  it("devuelve los metadatos de paginacion, no solo los eventos", async () => {
    // Ignorarlos dejaba invisible todo lo que pasara del evento numero 15.
    apiGetSimulado.mockResolvedValue(respuesta([1, 2, 3], 2, 5, 68));

    const pagina = await getEventsPage({}, 2);

    expect(pagina.page).toBe(2);
    expect(pagina.lastPage).toBe(5);
    expect(pagina.total).toBe(68);
    expect(pagina.events).toHaveLength(3);
  });

  it("mapea los eventos al formato de la aplicacion", async () => {
    apiGetSimulado.mockResolvedValue(respuesta([42]));

    const { events } = await getEventsPage();

    expect(events[0].id).toBe("42");
    expect(events[0].title).toBe("Evento 42");
  });

  it("una pagina sin resultados no es un error", async () => {
    apiGetSimulado.mockResolvedValue(respuesta([], 1, 1, 0));

    const pagina = await getEventsPage({ q: "no existe" });

    expect(pagina.events).toEqual([]);
    expect(pagina.total).toBe(0);
  });
});

describe("getMyEvents", () => {
  it("pide el endpoint propio del organizador", async () => {
    apiGetSimulado.mockResolvedValue(respuesta([1]));

    await getMyEvents();

    // `/events/mine` incluye los eventos ya celebrados, que `/events` oculta.
    expect(urlPedida()).toBe("/events/mine");
  });

  it("anade la pagina solo a partir de la segunda", async () => {
    apiGetSimulado.mockResolvedValue(respuesta([1], 2, 2));

    await getMyEvents(2);

    expect(urlPedida()).toBe("/events/mine?page=2");
  });
});

describe("getAllMyEvents", () => {
  it("recorre todas las paginas y las junta en orden", async () => {
    apiGetSimulado
      .mockResolvedValueOnce(respuesta([1, 2], 1, 3, 6))
      .mockResolvedValueOnce(respuesta([3, 4], 2, 3, 6))
      .mockResolvedValueOnce(respuesta([5, 6], 3, 3, 6));

    const eventos = await getAllMyEvents();

    expect(apiGetSimulado).toHaveBeenCalledTimes(3);
    expect(eventos.map((e) => e.id)).toEqual(["1", "2", "3", "4", "5", "6"]);
  });

  it("con una sola pagina no pide una segunda", async () => {
    apiGetSimulado.mockResolvedValue(respuesta([1, 2], 1, 1, 2));

    const eventos = await getAllMyEvents();

    expect(apiGetSimulado).toHaveBeenCalledTimes(1);
    expect(eventos).toHaveLength(2);
  });
});
