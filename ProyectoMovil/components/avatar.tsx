import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";

import { Fuente } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";

interface Props {
  /** De donde salen las iniciales cuando no hay foto. */
  nombre: string | null | undefined;
  foto?: string | null;
  /** Lado en puntos. El texto y el radio se calculan a partir de esto. */
  tamano?: number;
  /** Cuantas iniciales. Dos para personas, una para comentarios apretados. */
  letras?: 1 | 2;
  /** Para avatares sobre foto, donde el relleno claro por defecto se pierde. */
  fondo?: string;
  colorTexto?: string;
  /** Aro de un pixel. Lo usa la cabecera del evento sobre la imagen. */
  borde?: string;
}

function iniciales(nombre: string | null | undefined, cuantas: 1 | 2): string {
  const limpio = (nombre ?? "").trim();

  if (!limpio) {
    return cuantas === 1 ? "?" : "??";
  }

  return limpio.slice(0, cuantas).toUpperCase();
}

/**
 * La cara de alguien, o sus iniciales si todavia no tiene.
 *
 * Existe para que «foto o iniciales» se decida en **un solo sitio**. La regla
 * aparece en el perfil, en los comentarios, en las resenas, en la cabecera del
 * evento y en la pagina del organizador; escrita seis veces, seis sitios donde
 * olvidarse de la foto cuando por fin la hay.
 *
 * Las iniciales no son un parche temporal ni desaparecen cuando se anaden las
 * fotos: son el respaldo permanente para quien no quiera poner la suya, que en
 * una aplicacion de eventos locales es mucha gente.
 */
export function Avatar({
  nombre,
  foto,
  tamano = 42,
  letras = 2,
  fondo,
  colorTexto,
  borde,
}: Props) {
  const colors = useAppColors();

  const base = {
    width: tamano,
    height: tamano,
    borderRadius: tamano / 2,
    ...(borde ? { borderWidth: 1, borderColor: borde } : null),
  };

  if (foto) {
    return (
      <Image
        source={{ uri: foto }}
        style={[base, { backgroundColor: colors.surfaceAlt }]}
        accessibilityLabel={`Foto de ${nombre ?? "alguien"}`}
      />
    );
  }

  return (
    <View
      style={[
        styles.hueco,
        base,
        { backgroundColor: fondo ?? colors.primarySoft },
      ]}
    >
      <Text
        style={{
          // La proporcion mantiene las iniciales legibles en cualquier tamano;
          // con un tamano fijo se salen de un avatar de 28 y bailan en uno de 90.
          fontSize: Math.round(tamano * (letras === 1 ? 0.42 : 0.34)),
          fontFamily: Fuente.extra,
          color: colorTexto ?? colors.primaryStrong,
          letterSpacing: 0.2,
        }}
      >
        {iniciales(nombre, letras)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hueco: { alignItems: "center", justifyContent: "center" },
});
