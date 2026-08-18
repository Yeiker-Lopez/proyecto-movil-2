import React from "react";
import { Dimensions, FlatList, StyleSheet, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";

import { EventCardHorizontal } from "@/components/event-card-horizontal";
import { Space } from "@/constants/theme";
import type { EventItem } from "@/src/types";

/** Tarjetas por columna, segun la especificacion de diseno. */
const POR_COLUMNA = 3;

/**
 * Ancho de columna: casi toda la pantalla, dejando ver el borde de la
 * siguiente. Ese recorte es lo que comunica que hay mas contenido al lado sin
 * necesidad de flechas ni puntos.
 */
const ANCHO_COLUMNA = Dimensions.get("window").width - Space.lg * 2 - Space.md;

interface Props {
  events: EventItem[];
  savedIds: string[];
  onPressEvent: (event: EventItem) => void;
  onToggleSave: (event: EventItem) => void;
  onEndReached?: () => void;
  distanceFor?: (event: EventItem) => string | undefined;
}

/** Reparte la lista en columnas de tres. */
function agruparEnColumnas(events: EventItem[]): EventItem[][] {
  const columnas: EventItem[][] = [];

  for (let i = 0; i < events.length; i += POR_COLUMNA) {
    columnas.push(events.slice(i, i + POR_COLUMNA));
  }

  return columnas;
}

/**
 * Cuadricula horizontal: cada columna apila tres tarjetas.
 *
 * El desplazamiento se ajusta a la columna (`snapToInterval`) para que nunca
 * quede una a medias. La aparicion es escalonada: cada tarjeta entra con un
 * retardo proporcional a su posicion.
 */
export function EventGridHorizontal({
  events,
  savedIds,
  onPressEvent,
  onToggleSave,
  onEndReached,
  distanceFor,
}: Props) {
  const columnas = agruparEnColumnas(events);

  const renderColumna = ({
    item,
    index,
  }: {
    item: EventItem[];
    index: number;
  }) => (
    <View style={styles.column}>
      {item.map((event, fila) => (
        <Animated.View
          key={event.id}
          entering={FadeInUp.delay((index * POR_COLUMNA + fila) * 60).duration(
            360,
          )}
        >
          <EventCardHorizontal
            event={event}
            saved={savedIds.includes(event.id)}
            onPress={() => onPressEvent(event)}
            onToggleSave={() => onToggleSave(event)}
            distance={distanceFor?.(event)}
          />
        </Animated.View>
      ))}
    </View>
  );

  return (
    <FlatList
      data={columnas}
      renderItem={renderColumna}
      keyExtractor={(columna) => columna[0]?.id ?? "vacia"}
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={ANCHO_COLUMNA + Space.md}
      decelerationRate="fast"
      snapToAlignment="start"
      contentContainerStyle={styles.content}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.6}
      initialNumToRender={2}
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: Space.lg, gap: Space.md },
  column: { width: ANCHO_COLUMNA, gap: Space.sm + 2 },
});
