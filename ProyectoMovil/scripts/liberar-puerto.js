// Libera el puerto 8081 antes de arrancar Metro.
//
// Por que existe: si queda un Metro anterior vivo, `expo start` no falla, sino
// que pregunta «Port 8081 is being used by another process. Use port 8082
// instead?». Al aceptar, el QR pasa a apuntar al 8082 y el telefono responde
// «Could not connect to the server», porque el firewall y la configuracion
// esperan el 8081. El sintoma no se parece en nada a la causa, asi que mas vale
// no llegar a la pregunta.

const { execSync } = require("node:child_process");

const PUERTO = Number(process.argv[2] ?? 8081);

/** Devuelve los PID que escuchan en el puerto, sin duplicados. */
function buscarProcesos() {
  try {
    if (process.platform === "win32") {
      const salida = execSync(`netstat -ano -p tcp`, { encoding: "utf8" });
      const pids = salida
        .split(/\r?\n/)
        .filter((linea) => /LISTENING/i.test(linea))
        .filter((linea) => new RegExp(`[:.]${PUERTO}\\s`).test(linea))
        .map((linea) => linea.trim().split(/\s+/).pop())
        .filter((pid) => pid && pid !== "0");
      return [...new Set(pids)];
    }

    const salida = execSync(`lsof -ti tcp:${PUERTO}`, { encoding: "utf8" });
    return [...new Set(salida.split(/\s+/).filter(Boolean))];
  } catch {
    // Ni netstat ni lsof encontraron nada: el puerto esta libre.
    return [];
  }
}

const pids = buscarProcesos();

if (pids.length === 0) {
  console.log(`Puerto ${PUERTO} libre.`);
  process.exit(0);
}

for (const pid of pids) {
  try {
    if (process.platform === "win32") {
      execSync(`taskkill /PID ${pid} /F /T`, { stdio: "ignore" });
    } else {
      process.kill(Number(pid), "SIGKILL");
    }
    console.log(`Puerto ${PUERTO}: detenido el proceso ${pid}.`);
  } catch {
    console.warn(
      `Puerto ${PUERTO}: no se pudo detener el proceso ${pid}. ` +
        `Cierralo a mano antes de seguir.`,
    );
  }
}
