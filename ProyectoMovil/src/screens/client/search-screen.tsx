import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/empty-state";
import { EventCardHorizontal } from "@/components/event-card-horizontal";
import { LoadingState } from "@/components/loading-state";
import { NetworkErrorState } from "@/components/network-error-state";
import { PhotoBand, useBandaAltura } from "@/components/photo-band";
import { Fuente, Glyph, Space, Type } from "@/constants/theme";
import { useAppColors } from "@/src/context/theme-context";
import { useDebouncedValue } from "@/src/hooks/useDebouncedValue";
import {
  getEventsPage,
  type EventFilters,
} from "@/src/services/events-service";
import type { EventItem } from "@/src/types";
import {
  EVENT_CATEGORIES,
  paramToDateFilter,
  paramToPriceFilter,
} from "@/src/utils/event-helpers";

/**
 * Filtro rapido: la etiqueta que ve el usuario y los parametros que envia.
 *
 * Se declaran juntos para que reformular un rotulo no toque el filtrado, y
 * planos —no anidados por tipo— porque en pantalla son una sola fila: al
 * usuario le da igual si «Gratis» filtra por precio y «Hoy» por fecha.
 */
interface FiltroRapido {
  id: string;
  etiqueta: string;
  filtros: Partial<EventFilters>;
}

const FILTROS_RAPIDOS: FiltroRapido[] = [
  { id: "hoy", etiqueta: "Hoy", filtros: { fecha: "hoy" } },
  { id: "semana", etiqueta: "Esta semana", filtros: { fecha: "semana" } },
  { id: "gratis", etiqueta: "Gratis", filtros: { precio: "gratis" } },
  ...EVENT_CATEGORIES.filter((c) => c !== "Otro").map((categoria) => ({
    id: `cat-${categoria}`,
    etiqueta: categoria,
    filtros: { categoria },
  })),
];

/** Sugerencias que se ofrecen cuando todavia no se ha buscado nada. */
const SUGERENCIAS = [
  "Conciertos este fin de semana",
  "Algo gratis cerca del malecón",
  "Planes para ir en familia",
];

export function SearchScreen() {
  const router = useRouter();
  const colors = useAppColors();
  const styles = getStyles(colors);
  // La cabecera arranca donde la banda ya se fundio con el fondo: sobre la
  // fotografia no va texto.
  const alturaBanda = useBandaAltura("explorar");
  const params = useLocalSearchParams<{
    category?: string;
    precio?: string;
    fecha?: string;
  }>();

  const entrada = useRef<TextInput>(null);
  const [texto, setTexto] = useState("");
  const [activo, setActivo] = useState<string | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const consulta = useDebouncedValue(texto, 320);

  const filtros = useMemo<EventFilters>(() => {
    const rapido = FILTROS_RAPIDOS.find((f) => f.id === activo);
    return { q: consulta, ...(rapido?.filtros ?? {}) };
  }, [consulta, activo]);

  // Se serializa para compararlo por valor en las dependencias del efecto: el
  // objeto se crea nuevo en cada render y dispararia la carga sin parar.
  const clave = JSON.stringify(filtros);

  const cargarPrimeraPagina = useCallback(async () => {
    setLoading(true);
    let resultado;

    try {
      resultado = await getEventsPage(JSON.parse(clave) as EventFilters, 1);
    } catch {
      setError("No pudimos buscar ahora mismo. Revisa tu conexión.");
      setLoading(false);
      return;
    }

    setError(null);
    setEvents(resultado.events);
    setPage(resultado.page);
    setLastPage(resultado.lastPage);
    setTotal(resultado.total);
    setLoading(false);
  }, [clave]);

  useEffect(() => {
    cargarPrimeraPagina();
  }, [cargarPrimeraPagina]);

  // Las secciones de la portada abren esta pantalla con su filtro ya puesto,
  // de modo que «Ver todos» continua el criterio que el usuario venia mirando.
  useFocusEffect(
    useCallback(() => {
      const categoria = params.category ? String(params.category) : null;
      const precio = paramToPriceFilter(params.precio);
      const fecha = paramToDateFilter(params.fecha);

      if (categoria) {
        setActivo(`cat-${categoria}`);
      } else if (precio === "Gratis") {
        setActivo("gratis");
      } else if (fecha === "Hoy") {
        setActivo("hoy");
      } else if (fecha === "Esta semana") {
        setActivo("semana");
      }
    }, [params.category, params.precio, params.fecha]),
  );

  const cargarMas = async () => {
    if (loadingMore || loading || page >= lastPage) {
      return;
    }

    setLoadingMore(true);
    let resultado;

    try {
      resultado = await getEventsPage(
        JSON.parse(clave) as EventFilters,
        page + 1,
      );
    } catch {
      setLoadingMore(false);
      return;
    }

    // Se descartan los repetidos: entre dos peticiones puede publicarse un
    // evento y desplazar la ventana de paginacion.
    setEvents((actuales) => {
      const vistos = new Set(actuales.map((e) => e.id));
      return [
        ...actuales,
        ...resultado.events.filter((e) => !vistos.has(e.id)),
      ];
    });
    setPage(resultado.page);
    setLastPage(resultado.lastPage);
    setLoadingMore(false);
  };

  const alternarFiltro = (id: string) => {
    setActivo((actual) => (actual === id ? null : id));
  };

  const abrirEvento = (evento: EventItem) => {
    router.push({ pathname: "/event-detail", params: { id: evento.id } });
  };

  const hayCriterio = Boolean(consulta.trim()) || activo !== null;

  return (
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      {/* La fotografia marca donde estas, no por donde pasas. */}
      <PhotoBand variante="explorar" />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
        keyboardVerticalOffset={0}
      >
        {/*
          FlatList, no ScrollView: los resultados no tienen longitud acotada y
          antes se montaban todos de golpe con `.map()`, cada uno con su imagen
          remota. Era la ultima de las nueve listas sin virtualizar.

          La cabecera va como **elemento**, no como funcion ni componente: el
          buscador es un TextInput y VirtualizedList remonta una cabecera-funcion
          en cada render, de modo que perderia el foco a cada tecla.
        */}
        <FlatList
          contentContainerStyle={[styles.content, { paddingTop: alturaBanda }]}
          data={!loading && !error ? events : []}
          keyExtractor={(evento) => evento.id}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          keyboardDismissMode="on-drag"
          initialNumToRender={6}
          renderItem={({ item, index }) => (
            <Animated.View
              entering={FadeIn.delay(Math.min(index, 8) * 45).duration(280)}
              style={styles.fila}
            >
              <EventCardHorizontal
                event={item}
                saved={false}
                onPress={() => abrirEvento(item)}
                onToggleSave={() => abrirEvento(item)}
              />
            </Animated.View>
          )}
          ListHeaderComponent={
            <View>
              <Text style={styles.titulo}>Explorar</Text>

              {/*
                El buscador va arriba, dentro del flujo. Antes flotaba sobre el
                contenido y se solapaba con la barra de navegacion inferior, que
                paso de flotante a fija.
              */}
              <View style={styles.barra}>
                <Ionicons
                  name="search"
                  size={18}
                  color={colors.secondaryText}
                />

                <TextInput
                  ref={entrada}
                  value={texto}
                  onChangeText={setTexto}
                  placeholder="Busca eventos, lugares..."
                  placeholderTextColor={colors.secondaryText}
                  style={styles.barraInput}
                  returnKeyType="search"
                  autoCapitalize="sentences"
                  autoCorrect={false}
                  onSubmitEditing={() => Keyboard.dismiss()}
                />

                {texto.length > 0 ? (
                  <Pressable
                    onPress={() => setTexto("")}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Borrar la búsqueda"
                  >
                    <Ionicons
                      name="close-circle"
                      size={18}
                      color={colors.secondaryText}
                    />
                  </Pressable>
                ) : null}
              </View>

              {/* Fila de filtros. Sangra hasta el borde para que se vea que hay
                  mas contenido a la derecha sin necesidad de flechas. Sigue
                  siendo un ScrollView: es horizontal, no anida scroll vertical
                  y son cinco elementos fijos. */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.pills}
                style={styles.pillsScroll}
              >
                {FILTROS_RAPIDOS.map((filtro) => {
                  const seleccionado = activo === filtro.id;

                  return (
                    <Pressable
                      key={filtro.id}
                      onPress={() => alternarFiltro(filtro.id)}
                      style={[styles.pill, seleccionado && styles.pillActiva]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: seleccionado }}
                    >
                      <Text
                        style={[
                          styles.pillTexto,
                          seleccionado && styles.pillTextoActivo,
                        ]}
                      >
                        {filtro.etiqueta}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={styles.resultadosCabecera}>
                <Text style={styles.resultadosTitulo}>
                  {hayCriterio ? "Resultados" : "Toda la agenda"}
                </Text>
                {!loading && !error ? (
                  <Text style={styles.resultadosCuenta}>
                    {total} {total === 1 ? "evento" : "eventos"}
                  </Text>
                ) : null}
              </View>
            </View>
          }
          ListEmptyComponent={
            loading ? (
              <LoadingState message="Buscando..." />
            ) : error ? (
              <NetworkErrorState message={error} onRetry={cargarPrimeraPagina} />
            ) : (
              <View style={styles.vacio}>
                <EmptyState
                  title="Nada por aquí"
                  description="Prueba con otras palabras o quita los filtros."
                  actionLabel="Ver todo"
                  onAction={() => {
                    setTexto("");
                    setActivo(null);
                  }}
                />

                <Text style={styles.sugerenciasTitulo}>PRUEBA CON</Text>
                {SUGERENCIAS.map((sugerencia) => (
                  <Pressable
                    key={sugerencia}
                    onPress={() => setTexto(sugerencia)}
                    style={styles.sugerencia}
                  >
                    <Text style={styles.sugerenciaTexto}>{sugerencia}</Text>
                    <Text style={styles.sugerenciaFlecha}>{Glyph.arrow}</Text>
                  </Pressable>
                ))}
              </View>
            )
          }
          ListFooterComponent={
            page < lastPage && !loading ? (
              <Pressable
                onPress={cargarMas}
                style={styles.masBoton}
                disabled={loadingMore}
              >
                {loadingMore ? (
                  <ActivityIndicator color={colors.primaryStrong} />
                ) : (
                  <Text style={styles.masTexto}>Ver más eventos</Text>
                )}
              </Pressable>
            ) : null
          }
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: "transparent" },
    flex: { flex: 1 },
    // Deja sitio al buscador y a la barra flotante, que van superpuestos.
    content: {
      paddingHorizontal: Space.lg,
      paddingBottom: 130,
    },

    titulo: {
      ...Type.display,
      fontSize: 30,
      lineHeight: 35,
      fontFamily: Fuente.extra,
      letterSpacing: -0.9,
      color: colors.heading,
      marginBottom: Space.md,
    },

    /** Sangra a los lados para llegar al borde de la pantalla. */
    pillsScroll: { marginHorizontal: -Space.lg },
    pills: {
      paddingHorizontal: Space.lg,
      gap: Space.sm,
      paddingVertical: 2,
    },
    pill: {
      borderRadius: 999,
      paddingHorizontal: Space.md,
      paddingVertical: Space.sm + 2,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    pillActiva: {
      backgroundColor: colors.heading,
      borderColor: colors.heading,
    },
    pillTexto: {
      ...Type.caption,
      fontFamily: Fuente.media,
      color: colors.text,
    },
    pillTextoActivo: {
      color: colors.onHeading,
      fontFamily: Fuente.negrita,
    },

    resultadosCabecera: {
      flexDirection: "row",
      alignItems: "baseline",
      justifyContent: "space-between",
      marginTop: Space.xl,
      marginBottom: Space.md,
    },
    resultadosTitulo: { ...Type.heading, color: colors.heading },
    resultadosCuenta: { ...Type.caption, color: colors.secondaryOnPhoto },

    fila: { marginBottom: Space.sm + 4 },

    vacio: { gap: Space.sm },
    sugerenciasTitulo: {
      ...Type.overline,
      color: colors.secondaryText,
      marginTop: Space.lg,
      marginBottom: Space.xs,
    },
    sugerencia: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: Space.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    sugerenciaTexto: { ...Type.body, color: colors.text, flex: 1 },
    sugerenciaFlecha: { ...Type.body, color: colors.secondaryText },

    masBoton: {
      alignItems: "center",
      paddingVertical: Space.md,
      marginTop: Space.sm,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    masTexto: {
      ...Type.caption,
      fontFamily: Fuente.negrita,
      color: colors.primaryStrong,
    },

    barra: {
      flexDirection: "row",
      alignItems: "center",
      gap: Space.sm,
      backgroundColor: colors.searchBackground,
      borderRadius: 999,
      paddingHorizontal: Space.md,
      marginBottom: Space.lg,
    },
    barraInput: {
      flex: 1,
      ...Type.body,
      fontFamily: Fuente.media,
      color: colors.text,
      paddingVertical: Space.sm + 5,
    },
  });
