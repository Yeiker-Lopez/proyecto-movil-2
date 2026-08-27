import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const CLAVE = "evenfonic.preferencias";

/** Pestana en la que arranca la aplicacion. */
export type PantallaInicio = "inicio" | "explorar" | "asistente";

/**
 * Posicion de la burbuja, en **fracciones** de la pantalla y no en puntos.
 *
 * Si se guardaran puntos, girar el telefono o cambiar de dispositivo dejaria
 * la burbuja fuera de la pantalla.
 */
export interface PosicionBurbuja {
  /** 0 pegada al borde izquierdo, 1 al derecho. */
  x: number;
  /** Fraccion de la altura util. */
  y: number;
}

export interface Preferencias {
  burbujaActiva: boolean;
  posicionBurbuja: PosicionBurbuja;
  reducirAnimaciones: boolean;
  confirmarCompra: boolean;
  pantallaInicio: PantallaInicio;
}

const POR_DEFECTO: Preferencias = {
  burbujaActiva: true,
  posicionBurbuja: { x: 1, y: 0.72 },
  reducirAnimaciones: false,
  // Encendido de salida: emitir una entrada es irreversible, y equivocarse en
  // la cantidad no deberia costar una compra.
  confirmarCompra: true,
  pantallaInicio: "inicio",
};

/**
 * Lectura y validacion, **fuera del componente** a proposito.
 *
 * El compilador de React se rinde ante un `try/catch` que contenga
 * condicionales, encadenamiento opcional u operadores logicos, y cuando se
 * rinde deja el archivo entero sin memorizar sin decir nada. Aqui abajo no le
 * afecta: solo analiza componentes y hooks.
 */
function esPantallaInicio(valor: unknown): valor is PantallaInicio {
  return valor === "inicio" || valor === "explorar" || valor === "asistente";
}

function normalizar(bruto: unknown): Preferencias {
  const p = bruto as Partial<Preferencias> | null;
  const pos = p?.posicionBurbuja;

  const posicionValida =
    typeof pos?.x === "number" &&
    typeof pos?.y === "number" &&
    pos.x >= 0 &&
    pos.x <= 1 &&
    pos.y >= 0 &&
    pos.y <= 1;


  return {
    burbujaActiva:
      typeof p?.burbujaActiva === "boolean"
        ? p.burbujaActiva
        : POR_DEFECTO.burbujaActiva,
    posicionBurbuja: posicionValida
      ? { x: pos.x, y: pos.y }
      : POR_DEFECTO.posicionBurbuja,
    reducirAnimaciones:
      typeof p?.reducirAnimaciones === "boolean"
        ? p.reducirAnimaciones
        : POR_DEFECTO.reducirAnimaciones,
    confirmarCompra:
      typeof p?.confirmarCompra === "boolean"
        ? p.confirmarCompra
        : POR_DEFECTO.confirmarCompra,
    pantallaInicio: esPantallaInicio(p?.pantallaInicio)
      ? p.pantallaInicio
      : POR_DEFECTO.pantallaInicio,
  };
}

async function leerGuardadas(): Promise<Preferencias> {
  try {
    const crudo = await AsyncStorage.getItem(CLAVE);

    // Se valida lo leido: un valor corrupto dejaria la burbuja fuera de la
    // pantalla o la app arrancando en una ruta que no existe.
    return normalizar(crudo === null ? null : JSON.parse(crudo));
  } catch {
    // Sin preferencias guardadas, o con unas ilegibles, valen las de fabrica.
    // No hay nada que avisar: normalmente es el primer arranque.
    return POR_DEFECTO;
  }
}

interface PreferencesContextValue extends Preferencias {
  actualizar: (cambio: Partial<Preferencias>) => void;
  /** Falso hasta que se lee el disco, para no dar un salto al arrancar. */
  cargado: boolean;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [preferencias, setPreferencias] = useState<Preferencias>(POR_DEFECTO);
  const [cargado, setCargado] = useState(false);

  useEffect(() => {
    let vivo = true;

    leerGuardadas().then((leidas) => {
      if (!vivo) {
        return;
      }

      setPreferencias(leidas);
      setCargado(true);
    });

    return () => {
      vivo = false;
    };
  }, []);

  const actualizar = useCallback((cambio: Partial<Preferencias>) => {
    setPreferencias((actuales) => {
      const nuevas = { ...actuales, ...cambio };

      // Se escribe el objeto entero: son cinco campos y guardar cada uno por
      // separado multiplicaria las escrituras sin ganar nada.
      AsyncStorage.setItem(CLAVE, JSON.stringify(nuevas)).catch(() => {});

      return nuevas;
    });
  }, []);

  const valor = useMemo(
    () => ({ ...preferencias, actualizar, cargado }),
    [preferencias, actualizar, cargado],
  );

  return (
    <PreferencesContext.Provider value={valor}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const contexto = useContext(PreferencesContext);

  if (!contexto) {
    throw new Error("usePreferences debe usarse dentro de PreferencesProvider");
  }

  return contexto;
}
