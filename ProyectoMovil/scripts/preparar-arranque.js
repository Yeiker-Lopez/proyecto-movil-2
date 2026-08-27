/* global __dirname */
// Deja el entorno listo antes de arrancar Metro.
//
// Existe para que el telefono no vuelva a ver «Could not connect to the
// server». Ese error tiene dos causas y ninguna se parece a su sintoma:
//
//   1. El puerto se desplaza. Si queda un Metro anterior vivo, `expo start`
//      pregunta si usar el 8082; al aceptar, el QR apunta a un puerto que ni
//      el firewall ni la configuracion esperan.
//
//   2. La IP cambia. El router la reparte por DHCP, de modo que la que quedo
//      escrita en los `.env` deja de ser la de esta PC y el telefono llama a
//      una direccion en la que ya no hay nadie.
//
// Aqui se resuelven las dos antes de que Metro llegue a arrancar.

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const { liberarPuerto } = require("./liberar-puerto");

const PUERTO_METRO = 8081;
const PUERTO_API = 8000;

const RAIZ_MOVIL = path.resolve(__dirname, "..");
const ENV_MOVIL = path.join(RAIZ_MOVIL, ".env");
const ENV_API = path.resolve(RAIZ_MOVIL, "..", "EventosManta-API", ".env");

/**
 * IPv4 de esta PC en la red local.
 *
 * No vale con coger la primera que aparezca: esta maquina tambien levanta
 * interfaces virtuales (Radmin VPN, vEthernet de Hyper-V) con direcciones
 * perfectamente validas a las que el telefono no llega. Se prioriza el
 * adaptador inalambrico y, si no lo hay, el cableado, descartando siempre los
 * virtuales.
 */
function detectarIpLocal() {
  const interfaces = os.networkInterfaces();

  const candidatas = Object.entries(interfaces).flatMap(([nombre, direcciones]) =>
    (direcciones ?? [])
      .filter((d) => d.family === "IPv4" && !d.internal)
      .map((d) => ({ nombre, address: d.address })),
  );

  const esVirtual = (nombre) => /vethernet|virtual|vpn|loopback|hyper-v/i.test(nombre);
  const esWifi = (nombre) => /wi-?fi|wlan|wireless/i.test(nombre);
  const esCable = (nombre) => /ethernet|lan/i.test(nombre) && !esVirtual(nombre);

  const reales = candidatas.filter((c) => !esVirtual(c.nombre));

  return (
    reales.find((c) => esWifi(c.nombre))?.address ??
    reales.find((c) => esCable(c.nombre))?.address ??
    reales[0]?.address ??
    null
  );
}

/**
 * Reescribe una clave de un `.env` si su valor cambio.
 *
 * Solo toca esa linea: el resto del archivo se conserva tal cual, incluidos
 * los comentarios, que en estos dos explican para que sirve cada valor.
 */
function sincronizarClave(archivo, clave, valor) {
  if (!fs.existsSync(archivo)) {
    return { cambiado: false, motivo: "no existe" };
  }

  const contenido = fs.readFileSync(archivo, "utf8");
  const patron = new RegExp(`^${clave}=.*$`, "m");

  if (!patron.test(contenido)) {
    return { cambiado: false, motivo: `sin la clave ${clave}` };
  }

  const linea = `${clave}=${valor}`;

  if (contenido.match(patron)[0] === linea) {
    return { cambiado: false, motivo: "ya estaba al dia" };
  }

  fs.writeFileSync(archivo, contenido.replace(patron, linea));

  return { cambiado: true, motivo: null };
}

const detenidos = liberarPuerto(PUERTO_METRO);

if (detenidos > 0) {
  console.log(
    `Puerto ${PUERTO_METRO}: detenidos ${detenidos} proceso(s) que lo ocupaban.`,
  );
}

const ip = detectarIpLocal();

if (!ip) {
  console.warn(
    "Aviso: no se pudo detectar la IP local. Metro arranca igual, pero si el " +
      "telefono no conecta revisa la conexion de red de esta PC.",
  );
} else {
  const movil = sincronizarClave(
    ENV_MOVIL,
    "EXPO_PUBLIC_API_URL",
    `http://${ip}:${PUERTO_API}/api`,
  );
  const api = sincronizarClave(ENV_API, "APP_URL", `http://${ip}:${PUERTO_API}`);

  if (movil.cambiado || api.cambiado) {
    console.log(`La IP de esta PC cambio a ${ip}. Actualizados los .env.`);

    if (api.cambiado) {
      console.log("Reinicia tambien el backend para que tome la nueva APP_URL.");
    }
  }

  console.log("");
  console.log(`  Escanea el QR, o abre esta URL en Expo Go:`);
  console.log(`  exp://${ip}:${PUERTO_METRO}`);
  console.log("");
  console.log(
    "  No entres por «recientes» de Expo Go: guarda la direccion de la ultima",
  );
  console.log("  sesion y reintentaria una que ya no existe.");
  console.log("");
}
