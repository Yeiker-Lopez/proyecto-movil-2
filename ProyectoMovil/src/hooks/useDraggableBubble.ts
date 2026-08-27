import { useEffect } from "react";
import { Gesture } from "react-native-gesture-handler";
import {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import type { PosicionBurbuja } from "@/src/context/preferences-context";

interface Limites {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  /** Ancho de la pantalla: decide a que borde se imanta. */
  ancho: number;
  /** Lado de la burbuja. */
  lado: number;
}

/**
 * Arrastre e imantado de la burbuja.
 *
 * Vive en su propio archivo por una razon concreta: el compilador de React se
 * rinde ante la mutacion de una variable compartida dentro de un gesto
 * («This value cannot be modified»), y se rinde sobre **la funcion entera** que
 * la contiene. Con el gesto dentro del componente, el componente completo se
 * quedaba sin memorizar. Aqui, lo unico que pierde la memorizacion es este
 * hook, que devuelve dos objetos y poco mas.
 *
 * No es una limitacion que se pueda esquivar: mutar `.value` es la forma en
 * que Reanimated funciona.
 */
export function useDraggableBubble(
  posicion: PosicionBurbuja,
  limites: Limites,
  alSoltar: (posicion: PosicionBurbuja) => void,
) {
  const { minX, maxX, minY, maxY, ancho, lado } = limites;

  const x = useSharedValue(minX + (maxX - minX) * posicion.x);
  const y = useSharedValue(minY + (maxY - minY) * posicion.y);
  const inicioX = useSharedValue(0);
  const inicioY = useSharedValue(0);
  const escala = useSharedValue(1);

  // Si cambia el tamano de la pantalla —girarla, o un plegable— la burbuja se
  // recoloca en la misma fraccion en vez de quedarse fuera.
  useEffect(() => {
    x.value = withSpring(minX + (maxX - minX) * posicion.x);
    y.value = withSpring(minY + (maxY - minY) * posicion.y);
  }, [minX, maxX, minY, maxY, posicion.x, posicion.y, x, y]);

  const guardar = (finalX: number, finalY: number) => {
    alSoltar({
      x: maxX > minX ? (finalX - minX) / (maxX - minX) : 0,
      y: maxY > minY ? (finalY - minY) / (maxY - minY) : 0,
    });
  };

  const arrastre = Gesture.Pan()
    .onStart(() => {
      inicioX.value = x.value;
      inicioY.value = y.value;
      escala.value = withSpring(1.12);
    })
    .onUpdate((evento) => {
      x.value = Math.min(
        maxX,
        Math.max(minX, inicioX.value + evento.translationX),
      );
      y.value = Math.min(
        maxY,
        Math.max(minY, inicioY.value + evento.translationY),
      );
    })
    .onEnd(() => {
      // Se imanta al borde mas cercano: una burbuja parada en mitad de la
      // pantalla estorba siempre.
      const centro = x.value + lado / 2;
      const destinoX = centro < ancho / 2 ? minX : maxX;

      x.value = withSpring(destinoX, { damping: 18 });
      escala.value = withSpring(1);

      runOnJS(guardar)(destinoX, y.value);
    });

  const estilo = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { scale: escala.value },
    ],
  }));

  return { arrastre, estilo };
}
