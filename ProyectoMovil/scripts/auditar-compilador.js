// Comprueba que archivos quedan fuera del compilador de React.
//
// Por que existe: `app.json` activa `experiments.reactCompiler`, de modo que la
// memoizacion no se escribe a mano. Pero el compilador se rinde **por archivo**
// ante construcciones que no sabe analizar, y en produccion lo hace en silencio
// (`panicThreshold: 'NONE'`). Una sola linea no soportada deja la pantalla
// entera sin memoizar sin ningun aviso, y ni `tsc` ni `eslint` lo detectan.
//
// Este script compila cada archivo con el mismo plugin que usa el build y
// escucha sus eventos, que es la unica forma de ver esas renuncias.
//
// Uso:
//   node scripts/auditar-compilador.js                    # todo app/ components/ src/
//   node scripts/auditar-compilador.js ruta/al/archivo.tsx
//
// Sale con codigo 1 si algun archivo quedo fuera, para poder encadenarlo.

const babel = require("@babel/core");
const fs = require("node:fs");
const path = require("node:path");

const CARPETAS_POR_DEFECTO = ["app", "components", "src"];

// babel-preset-expo no esta en la raiz de node_modules, sino colgando de
// `expo`, asi que se resuelve desde ahi en lugar de por nombre.
const PRESET_EXPO = require.resolve("babel-preset-expo", {
  paths: [require.resolve("expo/package.json")],
});

/** Todos los .tsx bajo las carpetas indicadas, sin entrar en node_modules. */
function buscarArchivos(carpetas) {
  const encontrados = [];

  const recorrer = (directorio) => {
    for (const entrada of fs.readdirSync(directorio, { withFileTypes: true })) {
      const ruta = path.join(directorio, entrada.name);
      if (entrada.isDirectory()) {
        if (entrada.name !== "node_modules") recorrer(ruta);
      } else if (entrada.name.endsWith(".tsx")) {
        encontrados.push(ruta);
      }
    }
  };

  for (const carpeta of carpetas) {
    if (fs.existsSync(carpeta)) recorrer(carpeta);
  }

  return encontrados.sort();
}

/** Compila un archivo y devuelve los motivos por los que el compilador se rindio. */
function auditar(archivo) {
  const eventos = [];

  try {
    babel.transformSync(fs.readFileSync(archivo, "utf8"), {
      filename: archivo,
      presets: [[PRESET_EXPO, { jsxRuntime: "automatic" }]],
      plugins: [
        [
          "babel-plugin-react-compiler",
          {
            panicThreshold: "NONE",
            logger: {
              logEvent(_archivo, evento) {
                eventos.push(evento);
              },
            },
          },
        ],
      ],
      babelrc: false,
      configFile: false,
    });
  } catch (error) {
    return { error: error.message.split("\n")[0], renuncias: [], compiladas: 0 };
  }

  const renuncias = eventos.filter(
    (e) => e.kind === "CompileError" || e.kind === "CompileSkip",
  );

  return {
    error: null,
    renuncias,
    compiladas: eventos.filter((e) => e.kind === "CompileSuccess").length,
  };
}

const argumentos = process.argv.slice(2);
const archivos =
  argumentos.length > 0 ? argumentos : buscarArchivos(CARPETAS_POR_DEFECTO);

let fuera = 0;

for (const archivo of archivos) {
  const { error, renuncias, compiladas } = auditar(archivo);

  if (error) {
    console.log(`ERROR DE COMPILACION  ${archivo}\n   ${error}`);
    fuera++;
    continue;
  }

  if (renuncias.length === 0) {
    if (argumentos.length > 0) {
      console.log(`compilado (${compiladas} funciones)  ${archivo}`);
    }
    continue;
  }

  fuera++;
  console.log(`FUERA DEL COMPILADOR  ${archivo}`);

  for (const renuncia of renuncias) {
    const detalle = renuncia.detail ?? {};
    const motivo = detalle.reason ?? detalle.description ?? renuncia.kind;
    const linea = detalle.loc?.start?.line;
    console.log(`   ${motivo}${linea ? ` (linea ${linea})` : ""}`);
  }
}

console.log(
  `\n${archivos.length - fuera} de ${archivos.length} dentro del compilador.`,
);

process.exit(fuera > 0 ? 1 : 0);
