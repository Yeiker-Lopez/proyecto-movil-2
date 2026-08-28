import {
  mapApiEventToEventItem,
  mapApiTicketToTicket,
  mapApiUserToAuthUser,
  resolveMediaUrl,
  resolveOptionalMediaUrl,
  type ApiEvent,
  type ApiTicket,
  type ApiUser,
} from "@/src/services/api-mappers";
import { DEFAULT_EVENT_IMAGE } from "@/src/utils/event-helpers";

/*
 * La URL de la API se fija aqui en lugar de heredar la del `.env`: estas
 * pruebas comprueban precisamente la reescritura de direcciones, y con la del
 * entorno pasarian o fallarian segun la maquina donde se ejecuten.
 *
 * La llamada va despues de los imports por legibilidad; Babel la eleva por
 * encima de ellos, que es lo que hace que `api-mappers` lea ya el valor
 * simulado al importarse.
 */
jest.mock("@/src/config/api", () => ({
  API_BASE_URL: "http://192.168.100.130:8000/api",
}));

const ORIGEN = "http://192.168.100.130:8000";

function apiUser(cambios: Partial<ApiUser> = {}): ApiUser {
  return {
    id: 7,
    nombre: "Angel Jaramillo",
    email: "angel@eventosmanta.com",
    role: "cliente",
    ...cambios,
  };
}

function apiEvent(cambios: Partial<ApiEvent> = {}): ApiEvent {
  return {
    id: 42,
    titulo: "Concierto en el Malecon",
    descripcion: "Musica en vivo frente al mar.",
    categoria: "Música",
    fecha: "2026-09-15",
    ciudad: "Manta",
    direccion: "Malecon Escenico",
    precio: 15,
    capacidad: 200,
    organizador_id: 3,
    ...cambios,
  };
}

describe("resolveMediaUrl", () => {
  it("convierte una ruta relativa en absoluta contra el origen de la API", () => {
    expect(resolveMediaUrl("/storage/eventos/foto.jpg")).toBe(
      `${ORIGEN}/storage/eventos/foto.jpg`,
    );
  });

  it("reescribe localhost, 127.0.0.1 y 10.0.2.2 a la direccion de la API", () => {
    // Es lo que hace que las imagenes carguen en un telefono real: el servidor
    // las anuncia con la direccion desde la que se genero la URL, que en el
    // telefono no apunta a ninguna parte.
    for (const host of ["127.0.0.1", "localhost", "10.0.2.2"]) {
      expect(resolveMediaUrl(`http://${host}:8000/storage/foto.jpg`)).toBe(
        `${ORIGEN}/storage/foto.jpg`,
      );
    }
  });

  it("deja intacta una URL de otro servidor", () => {
    const externa = "https://images.example.com/cartel.jpg";

    expect(resolveMediaUrl(externa)).toBe(externa);
  });

  it("sin imagen devuelve la de relleno, para que la tarjeta no quede rota", () => {
    expect(resolveMediaUrl(null)).toBe(DEFAULT_EVENT_IMAGE);
    expect(resolveMediaUrl(undefined)).toBe(DEFAULT_EVENT_IMAGE);
    expect(resolveMediaUrl("")).toBe(DEFAULT_EVENT_IMAGE);
  });

  it("una URL ilegible se devuelve tal cual, sin reventar", () => {
    expect(resolveMediaUrl("no-es-una-url")).toBe("no-es-una-url");
  });
});

describe("resolveOptionalMediaUrl", () => {
  it("sin foto devuelve nulo, no la imagen de relleno", () => {
    // Un avatar vacio son las iniciales de la persona; el paisaje de relleno
    // ahi seria un error.
    expect(resolveOptionalMediaUrl(null)).toBeNull();
    expect(resolveOptionalMediaUrl("")).toBeNull();
  });

  it("con foto la resuelve igual que resolveMediaUrl", () => {
    expect(resolveOptionalMediaUrl("/storage/perfil/7.jpg")).toBe(
      `${ORIGEN}/storage/perfil/7.jpg`,
    );
  });
});

describe("mapApiUserToAuthUser", () => {
  it("conserva el rol de administrador", () => {
    // Regresion: el admin caia en el `else` y se degradaba a cliente, con lo
    // que perdia sus permisos dentro de la aplicacion.
    expect(mapApiUserToAuthUser(apiUser({ role: "admin" })).role).toBe("admin");
  });

  it("conserva el rol de organizador", () => {
    expect(mapApiUserToAuthUser(apiUser({ role: "organizador" })).role).toBe(
      "organizador",
    );
  });

  it("un rol desconocido cae a cliente, nunca a algo con mas permisos", () => {
    expect(mapApiUserToAuthUser(apiUser({ role: "superadmin" })).role).toBe(
      "cliente",
    );
  });

  it("toma canPublish de la API y no lo deduce del rol", () => {
    // Un organizador pendiente de revision tiene el rol pero no puede publicar.
    const pendiente = mapApiUserToAuthUser(
      apiUser({
        role: "organizador",
        estado_organizador: "pendiente",
        puede_publicar: false,
      }),
    );

    expect(pendiente.role).toBe("organizador");
    expect(pendiente.canPublish).toBe(false);
  });

  it("sin el campo, canPublish es falso: no se publica por omision", () => {
    expect(mapApiUserToAuthUser(apiUser()).canPublish).toBe(false);
  });

  it("resuelve las direcciones de foto, galeria y fotos del local", () => {
    const usuario = mapApiUserToAuthUser(
      apiUser({
        foto_perfil: "/storage/perfil/7.jpg",
        galeria: ["/storage/galeria/1.jpg"],
        fotos_local: ["http://127.0.0.1:8000/storage/local/1.jpg"],
      }),
    );

    expect(usuario.photo).toBe(`${ORIGEN}/storage/perfil/7.jpg`);
    expect(usuario.gallery).toEqual([`${ORIGEN}/storage/galeria/1.jpg`]);
    expect(usuario.venuePhotos).toEqual([`${ORIGEN}/storage/local/1.jpg`]);
  });

  it("sin galerias devuelve listas vacias, no nulos", () => {
    const usuario = mapApiUserToAuthUser(apiUser());

    expect(usuario.gallery).toEqual([]);
    expect(usuario.venuePhotos).toEqual([]);
    expect(usuario.photo).toBeNull();
  });
});

describe("mapApiEventToEventItem", () => {
  it("usa el horario que da la API", () => {
    expect(
      mapApiEventToEventItem(apiEvent({ horario: "20:00 - 23:00" })).time,
    ).toBe("20:00 - 23:00");
  });

  it("lo compone de hora_inicio y hora_fin si no viene hecho", () => {
    expect(
      mapApiEventToEventItem(
        apiEvent({ hora_inicio: "20:00", hora_fin: "23:00" }),
      ).time,
    ).toBe("20:00 - 23:00");
  });

  it("sin horas deja el horario vacio en lugar de inventarlo", () => {
    // Regresion: devolvia un "19:00 - 23:00" fijo, y alguien podia presentarse
    // a una hora que no existia.
    expect(mapApiEventToEventItem(apiEvent()).time).toBe("");
  });

  it("cuando no hay disponibles, asume la capacidad entera", () => {
    expect(
      mapApiEventToEventItem(apiEvent({ capacidad: 200 })).available,
    ).toBe(200);
  });

  it("respeta disponibles cuando llega, incluido el cero", () => {
    // El cero es el caso que importa: agotado no es lo mismo que sin dato.
    expect(
      mapApiEventToEventItem(apiEvent({ capacidad: 200, disponibles: 0 }))
        .available,
    ).toBe(0);
  });

  it("convierte a numero el precio que la API manda como cadena", () => {
    const evento = mapApiEventToEventItem(
      apiEvent({ precio: "15.50" as unknown as number }),
    );

    expect(evento.price).toBe(15.5);
    expect(typeof evento.price).toBe("number");
  });

  it("sin organizador pone una etiqueta generica en vez de dejarlo vacio", () => {
    expect(mapApiEventToEventItem(apiEvent()).organizer).toBe("Organizador");
  });

  it("no recalcula la valoracion: la toma tal cual de la API", () => {
    const evento = mapApiEventToEventItem(
      apiEvent({ promedio_calificacion: 4.5, total_resenas: 12 }),
    );

    expect(evento.rating).toBe(4.5);
    expect(evento.reviewCount).toBe(12);
  });

  it("sin resenas, la valoracion es nula y el recuento cero", () => {
    const evento = mapApiEventToEventItem(apiEvent());

    expect(evento.rating).toBeNull();
    expect(evento.reviewCount).toBe(0);
  });

  it("los identificadores viajan como cadena", () => {
    // Las pantallas los comparan con los parametros de la ruta, que son texto.
    const evento = mapApiEventToEventItem(apiEvent({ id: 42 }));

    expect(evento.id).toBe("42");
    expect(typeof evento.createdBy).toBe("string");
  });
});

describe("mapApiTicketToTicket", () => {
  function apiTicket(cambios: Partial<ApiTicket> = {}): ApiTicket {
    return {
      id: 5,
      usuario_id: 7,
      evento_id: 42,
      codigo_unico: "EM-ABC123",
      titular: "Angel Jaramillo",
      zona: "General",
      cantidad: 2,
      precio_pagado: 15,
      total_pagado: 30,
      escaneado: false,
      ...cambios,
    };
  }

  it("conserva el codigo unico, que es lo que se lee del QR", () => {
    expect(mapApiTicketToTicket(apiTicket()).codigo_unico).toBe("EM-ABC123");
  });

  it("refleja si la entrada ya fue escaneada", () => {
    expect(mapApiTicketToTicket(apiTicket({ escaneado: true })).scanned).toBe(
      true,
    );
    expect(mapApiTicketToTicket(apiTicket({ escaneado: false })).scanned).toBe(
      false,
    );
  });

  it("sin el evento cargado, muestra una etiqueta en vez de dejarlo vacio", () => {
    // `evento` solo llega si la consulta lo cargo; la entrada tiene que
    // seguir siendo legible aunque falte.
    expect(mapApiTicketToTicket(apiTicket()).eventTitle).toBe("Evento");
  });

  it("convierte a numero los importes que la API manda como cadena", () => {
    const entrada = mapApiTicketToTicket(
      apiTicket({
        precio_pagado: "15.50" as unknown as number,
        total_pagado: "31.00" as unknown as number,
      }),
    );

    expect(entrada.price).toBe(15.5);
    expect(entrada.total).toBe(31);
  });
});
