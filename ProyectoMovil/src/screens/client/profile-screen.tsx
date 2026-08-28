import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import { SafeAreaView } from "react-native-safe-area-context";

import { Avatar } from "@/components/avatar";
import {
  elegirFoto,
  quitarFotoDeGaleria,
  quitarFotoDePerfil,
  subirFotoAGaleria,
  subirFotoDePerfil,
} from "@/src/services/profile-media-service";

import { Ionicons } from "@expo/vector-icons";

import { PhotoBand, useBandaAltura } from "@/components/photo-band";
import { usePreferences } from "@/src/context/preferences-context";

import { useAppColors, useAppTheme } from "@/src/context/theme-context";
import { useAuth, type AuthUser } from "@/src/context/auth-context";
import { useToast } from "@/src/context/toast-context";
import { getValidationMessage } from "@/src/services/api-client";
import { getFavoriteIds } from "@/src/services/favorites-service";
import { getMyTickets } from "@/src/services/tickets-service";
import { Fuente, Glyph, Space, Type } from "@/constants/theme";

// Sin iconos: la navegacion de menus se indica solo con el caracter «›».
/**
 * Menu reagrupado.
 *
 * Antes «Mis favoritos» vivia en «Mi cuenta» y «Mis entradas» en «Mis
 * eventos», siendo las dos cosas guardadas por el usuario. Ahora la division
 * es la unica que se sostiene: lo que es tuyo y lo que configura la app.
 *
 * «Mi perfil» pasa a llamarse «Editar perfil», que es lo que hace: la primera
 * fila de la pestana Perfil no puede llamarse igual que la pestana.
 */
const loTuyoItems = [
  { label: "Mis entradas", action: "tickets", contador: "entradas" },
  { label: "Mis favoritos", action: "favorites", contador: "favoritos" },
  { label: "Historial de compras", action: "history" },
  { label: "Organizadores que sigues", action: "following" },
];

/** Solo para quien la API autoriza a publicar; a un cliente le daria 403. */
const organizerItems = [{ label: "Publicar evento", action: "create-event" }];

const ajustesItems = [
  { label: "Editar perfil", action: "profile" },
  { label: "Preferencias", action: "settings" },
  { label: "Tu cuenta", action: "account" },
];

/** Meses en abreviatura para el «socio desde» del carne. */
const MESES = [
  "ENE",
  "FEB",
  "MAR",
  "ABR",
  "MAY",
  "JUN",
  "JUL",
  "AGO",
  "SEP",
  "OCT",
  "NOV",
  "DIC",
];

/** «AGO 2026». Vacio si la API no mando la fecha de alta. */
function socioDesde(iso: string | null): string {
  if (!iso) return "";

  const fecha = new Date(iso);

  if (Number.isNaN(fecha.getTime())) return "";

  return `${MESES[fecha.getMonth()]} ${fecha.getFullYear()}`;
}

/**
 * Numero de socio.
 *
 * Se deriva del identificador, asi que es estable y no hace falta guardarlo.
 * Hoy no lo escanea nada: existe para identificar la cuenta en atencion al
 * cliente y para el dia que haya eventos con lista de invitados.
 */
function codigoSocio(id: string, nombre: string): string {
  const iniciales = nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  return `EVF-${iniciales || "XX"}-${id.padStart(4, "0")}`;
}

/** Que decir en la mitad de abajo del carne, segun el estado real. */
function estadoDeCuenta(
  role: string,
  organizerStatus: string | null,
  rejectionReason: string | null,
): {
  texto: string;
  tono: "neutro" | "espera" | "bien" | "mal";
  detalle?: string;
} {
  if (role === "admin") {
    return { texto: "ADMINISTRACIÓN", tono: "bien" };
  }

  switch (organizerStatus) {
    case "pendiente":
      return {
        texto: "ORGANIZADOR · EN REVISIÓN",
        tono: "espera",
        detalle: "Te avisamos en cuanto revisemos tus datos.",
      };
    case "aprobado":
      return { texto: "ORGANIZADOR · VERIFICADO", tono: "bien" };
    case "rechazado":
      return {
        texto: "ORGANIZADOR · NO APROBADO",
        tono: "mal",
        detalle: rejectionReason ?? undefined,
      };
    default:
      return { texto: "CUENTA DE ASISTENTE", tono: "neutro" };
  }
}

/**
 * Cuanto falta por rellenar.
 *
 * Son los cuatro datos que la API ya guarda y que sirven para algo: el celular
 * para avisar de cambios de hora, la ciudad para afinar lo que se recomienda,
 * y la cedula y la fecha para validar identidad y edad.
 */
function progresoPerfil(datos: {
  celular: string | null;
  ciudad: string | null;
  cedula: string | null;
  fechaNacimiento: string | null;
}): { porcentaje: number; faltan: string[] } {
  const campos: [string, string | null][] = [
    ["el celular", datos.celular],
    ["la ciudad", datos.ciudad],
    ["la cédula", datos.cedula],
    ["la fecha de nacimiento", datos.fechaNacimiento],
  ];

  const faltan = campos.filter(([, v]) => !v).map(([nombre]) => nombre);
  const puestos = campos.length - faltan.length;

  return {
    porcentaje: Math.round((puestos / campos.length) * 100),
    faltan,
  };
}

export function ProfileScreen() {
  const colors = useAppColors();
  // La cabecera arranca donde la banda ya se fundio con el fondo: sobre la
  // fotografia no va texto.
  const alturaBanda = useBandaAltura("perfil");
  const { effectiveMode, setMode } = useAppTheme();
  // Solo los dos interruptores que **funcionan hoy**. Los demas viven en
  // Preferencias, y los que aun no existen salen alli marcados.
  const { burbujaActiva, actualizar } = usePreferences();
  const { user, logout, applyUser } = useAuth();
  const { showToast } = useToast();
  const styles = getStyles(colors, effectiveMode);
  // Una sola bandera para las dos subidas: no se puede estar eligiendo la foto
  // de perfil y una de galeria a la vez, y dos banderas serian dos estados que
  // mantener en sincronia sin necesidad.
  const [subiendo, setSubiendo] = useState(false);
  const [ticketCount, setTicketCount] = useState(0);
  const [favoriteCount, setFavoriteCount] = useState(0);
  // Lo decide la API, no el rol: un organizador pendiente de revision todavia
  // no puede publicar y no debe ver la opcion.
  const puedePublicar = user?.canPublish ?? false;

  useFocusEffect(
    useCallback(() => {
      if (!user) {
        setTicketCount(0);
        setFavoriteCount(0);
        return;
      }
      getMyTickets().then((tickets) => setTicketCount(tickets.length));
      getFavoriteIds().then((ids) => setFavoriteCount(ids.length));
      // Basta con las cifras: pedir todos los eventos solo para saber si hay
      // alguno era desproporcionado.
    }, [user]),
  );

  // If not logged, render a minimal profile with theme toggle and prompt to login/register
  if (!user) {
    return (
      <SafeAreaView style={styles.container} edges={["left", "right"]}>
        {/* La fotografia marca donde estas, no por donde pasas. */}
        <PhotoBand variante="perfil" />

        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: alturaBanda }]}
        >
          {/* Misma tarjeta que con sesion, sin las cifras: un invitado no
              tiene entradas ni favoritos que contar. */}
          <View style={styles.tarjetaPerfil}>
            <View style={styles.identidad}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>CL</Text>
              </View>

              <View style={styles.identidadTexto}>
                <Text style={styles.name}>Invitado</Text>
                <Text style={styles.email} numberOfLines={1}>
                  Inicia sesión para más funciones
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Ajustes básicos</Text>
            <Pressable
              onPress={() => router.push("/login")}
              style={styles.option}
            >
              <Text style={styles.optionText}>
                Iniciar sesión / Crear cuenta
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.push("/settings")}
              style={styles.option}
            >
              <Text style={styles.optionText}>Tema / Modo oscuro</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const handleMenuPress = (action: string) => {
    switch (action) {
      case "profile":
        router.push("/profile-edit");
        break;
      case "favorites":
        router.push("/favorites");
        break;
      case "create-event":
        router.push("/create-event");
        break;
      case "tickets":
        router.push("/(tabs)/tickets");
        break;
      case "history":
        router.push("/purchase-history");
        break;
      case "notifications":
        router.push("/notifications");
        break;
      case "settings":
        router.push("/settings");
        break;
      case "account":
        router.push("/account");
        break;
      case "following":
        router.push("/following");
        break;
      case "admin":
        router.push("/admin");
        break;
      default:
        break;
    }
  };

  const modoOscuro = effectiveMode === "dark";

  const alta = socioDesde(user?.createdAt ?? null);
  const codigo = codigoSocio(user?.id ?? "0", user?.name ?? "");
  const estado = estadoDeCuenta(
    user?.role ?? "cliente",
    user?.organizerStatus ?? null,
    user?.rejectionReason ?? null,
  );
  const progreso = progresoPerfil({
    celular: user?.celular ?? null,
    ciudad: user?.ciudad ?? null,
    cedula: user?.cedula ?? null,
    fechaNacimiento: user?.fechaNacimiento ?? null,
  });
  const tonos = {
    neutro: styles.tonoNeutro,
    espera: styles.tonoEspera,
    bien: styles.tonoBien,
    mal: styles.tonoMal,
  };

  /**
   * Elige, sube y guarda. El error se ensena y no se traga.
   *
   * La API devuelve el usuario ya actualizado, asi que `applyUser` lo deja
   * puesto en memoria y en disco de una vez: sin eso la foto nueva se veria
   * aqui y en ninguna otra pantalla hasta reiniciar.
   */
  const conFoto = async (
    cuadrada: boolean,
    subir: (uri: string) => Promise<AuthUser>,
  ) => {
    if (subiendo) {
      return;
    }

    try {
      const uri = await elegirFoto(cuadrada);

      if (!uri) {
        return;
      }

      setSubiendo(true);
      await applyUser(await subir(uri));
    } catch (fallo) {
      showToast(
        getValidationMessage(fallo, "No pudimos subir la foto."),
        "error",
      );
    }

    setSubiendo(false);
  };

  const tocarAvatar = () => {
    if (!user?.photo) {
      conFoto(true, subirFotoDePerfil);
      return;
    }

    // Con foto puesta hay dos cosas que se pueden querer, y un menu nativo las
    // resuelve sin inventar una pantalla para dos botones.
    Alert.alert("Tu foto de perfil", undefined, [
      { text: "Cambiar la foto", onPress: () => conFoto(true, subirFotoDePerfil) },
      {
        text: "Quitarla",
        style: "destructive",
        onPress: async () => {
          try {
            await applyUser(await quitarFotoDePerfil());
          } catch (fallo) {
            showToast(
              getValidationMessage(fallo, "No pudimos quitar la foto."),
              "error",
            );
          }
        },
      },
      { text: "Cancelar", style: "cancel" },
    ]);
  };

  const quitarDeGaleria = (url: string) => {
    Alert.alert("Quitar esta foto", "Se borra de tu galería.", [
      {
        text: "Quitar",
        style: "destructive",
        onPress: async () => {
          try {
            await applyUser(await quitarFotoDeGaleria(url));
          } catch (fallo) {
            showToast(
              getValidationMessage(fallo, "No pudimos quitarla."),
              "error",
            );
          }
        },
      },
      { text: "Cancelar", style: "cancel" },
    ]);
  };

  const handleLogout = () => {
    Alert.alert("Cerrar sesión", "¿Quieres salir de tu cuenta?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Cerrar sesión",
        style: "destructive",
        onPress: async () => {
          await logout();
          showToast("Sesión cerrada correctamente.", "success");
          router.replace("/login");
        },
      },
    ]);
  };

  // Los contadores van en la propia fila: se sabe que hay dentro antes de
  // tocar, que es justo lo que una lista de enlaces no dice.
  const contadores: Record<string, number> = {
    entradas: ticketCount,
    favoritos: favoriteCount,
  };

  const renderSection = (
    title: string,
    items: { label: string; action: string; contador?: string }[],
  ) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {items.map((item) => (
        <Pressable
          key={item.label}
          onPress={() => handleMenuPress(item.action)}
          style={styles.option}
        >
          <Text style={styles.optionText}>{item.label}</Text>
          <View style={styles.optionDerecha}>
            {item.contador ? (
              <Text style={styles.optionContador}>
                {contadores[item.contador] ?? 0}
              </Text>
            ) : null}
            <Text style={styles.optionArrow}>{Glyph.chevron}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      {/* La fotografia marca donde estas, no por donde pasas. */}
      <PhotoBand variante="perfil" />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: alturaBanda }]}
        showsVerticalScrollIndicator={false}
      >
        {/*
          Carne de cuenta.

          La identidad arriba, la perforacion en medio y, en la mitad de abajo,
          el estado real de la cuenta. La perforacion es el mismo gesto que la
          confirmacion de compra y Mis entradas: la aplicacion empieza a tener
          un idioma propio en tres sitios a la vez.
        */}
        <View style={styles.carne}>
          <View style={styles.carneArriba}>
            {/*
              El avatar es el sitio donde la gente busca su foto, asi que es el
              sitio donde se pone. Un ajuste llamado «foto de perfil» enterrado
              en una lista no lo encuentra nadie.
            */}
            <Pressable
              onPress={tocarAvatar}
              disabled={subiendo}
              accessibilityRole="button"
              accessibilityLabel={
                user?.photo ? "Cambiar tu foto de perfil" : "Poner tu foto de perfil"
              }
            >
              <Avatar nombre={user?.name} foto={user?.photo} tamano={62} />

              <View style={styles.insignia}>
                {subiendo ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="camera" size={13} color="#FFFFFF" />
                )}
              </View>
            </Pressable>

            <View style={styles.identidadTexto}>
              {alta ? (
                <Text style={styles.rotuloMono}>SOCIO DESDE {alta}</Text>
              ) : null}
              <Text style={styles.name} numberOfLines={1}>
                {user?.name ?? "Cliente"}
              </Text>
              <Text style={styles.email} numberOfLines={1}>
                {user?.email ?? "cliente@eventosmanta.com"}
              </Text>
            </View>
          </View>

          <View style={styles.perforacion}>
            <View style={[styles.muesca, styles.muescaIzquierda]} />
            <View style={styles.lineaPerforada} />
            <View style={[styles.muesca, styles.muescaDerecha]} />
          </View>

          <View style={styles.carneAbajo}>
            <View style={styles.estadoTexto}>
              <Text style={styles.rotuloMono}>ESTADO</Text>
              <Text style={[styles.estadoValor, tonos[estado.tono]]}>
                {estado.texto}
              </Text>
              {estado.detalle ? (
                <Text style={styles.estadoDetalle}>{estado.detalle}</Text>
              ) : null}
            </View>

            {/*
              El codigo se deriva del identificador, asi que es estable sin
              guardarlo. Hoy no lo escanea nada: esta para atencion al cliente
              y para el dia que haya eventos con lista de invitados.
            */}
            <View style={styles.codigoBloque}>
              <QRCode value={codigo} size={54} backgroundColor="transparent" />
              <Text style={styles.codigoTexto}>{codigo}</Text>
            </View>
          </View>
        </View>

        <View style={styles.cifras}>
          <View style={styles.cifra}>
            <Text style={styles.statValue}>{ticketCount}</Text>
            <Text style={styles.statLabel}>Entradas</Text>
          </View>

          <View style={styles.separadorCifras} />

          <View style={styles.cifra}>
            <Text style={styles.statValue}>{favoriteCount}</Text>
            <Text style={styles.statLabel}>Favoritos</Text>
          </View>
        </View>

        {/* Solo aparece si de verdad falta algo. Con el perfil completo, este
            bloque desaparece y la pantalla queda limpia. */}
        {progreso.faltan.length > 0 ? (
          <Pressable
            style={styles.completar}
            onPress={() => router.push("/profile-edit")}
            accessibilityRole="button"
          >
            <View style={styles.completarFila}>
              <Text style={styles.completarTitulo}>Completa tu perfil</Text>
              <Text style={styles.completarPorcentaje}>
                {progreso.porcentaje}%
              </Text>
            </View>

            <View style={styles.pista}>
              <View
                style={[styles.avance, { width: `${progreso.porcentaje}%` }]}
              />
            </View>

            <Text style={styles.completarAyuda}>
              Te falta {progreso.faltan.join(", ")}. Lo usamos para avisarte si
              un evento cambia de hora.
            </Text>
          </Pressable>
        ) : null}

        {/*
          Accesos rapidos: los dos ajustes que se tocan a menudo, a un toque
          desde donde ya estas. No se suman mas: una fila de tarjetas deja de
          ser rapida en cuanto hay que leerla.
        */}
        <View style={styles.rapidos}>
          <Pressable
            style={styles.rapido}
            onPress={() => setMode(modoOscuro ? "light" : "dark")}
            accessibilityRole="switch"
            accessibilityState={{ checked: modoOscuro }}
          >
            <Switch
              value={modoOscuro}
              onValueChange={(valor) => setMode(valor ? "dark" : "light")}
              trackColor={{ false: colors.borderStrong, true: colors.accent }}
              thumbColor="#FFFFFF"
              pointerEvents="none"
            />
            <Text style={styles.rapidoTexto}>Modo{"\n"}oscuro</Text>
          </Pressable>

          <Pressable
            style={styles.rapido}
            onPress={() => actualizar({ burbujaActiva: !burbujaActiva })}
            accessibilityRole="switch"
            accessibilityState={{ checked: burbujaActiva }}
          >
            <Switch
              value={burbujaActiva}
              onValueChange={(valor) => actualizar({ burbujaActiva: valor })}
              trackColor={{ false: colors.borderStrong, true: colors.accent }}
              thumbColor="#FFFFFF"
              pointerEvents="none"
            />
            <Text style={styles.rapidoTexto}>Burbuja{"\n"}flotante</Text>
          </Pressable>
        </View>

        {/*
          Tus fotos.

          Van despues de los accesos rapidos y antes de las listas de ajustes:
          es contenido, no configuracion, y mezclarlo con «Lo tuyo» lo
          convertiria en una fila de menu mas.
        */}
        <View style={styles.galeria}>
          <Text style={styles.galeriaRotulo}>
            TUS FOTOS{user?.gallery.length ? ` · ${user.gallery.length}` : ""}
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.galeriaFila}
          >
            {(user?.gallery ?? []).map((url) => (
              <Pressable
                key={url}
                onLongPress={() => quitarDeGaleria(url)}
                delayLongPress={400}
                accessibilityRole="imagebutton"
                accessibilityLabel="Tu foto. Mantén pulsado para quitarla."
              >
                <Image source={{ uri: url }} style={styles.galeriaFoto} />
              </Pressable>
            ))}

            <Pressable
              onPress={() => conFoto(false, subirFotoAGaleria)}
              disabled={subiendo}
              style={styles.galeriaAnadir}
              accessibilityRole="button"
              accessibilityLabel="Añadir una foto a tu galería"
            >
              {subiendo ? (
                <ActivityIndicator size="small" color={colors.primaryStrong} />
              ) : (
                <>
                  <Ionicons name="add" size={22} color={colors.primaryStrong} />
                  <Text style={styles.galeriaAnadirTexto}>Añadir</Text>
                </>
              )}
            </Pressable>
          </ScrollView>

          {(user?.gallery.length ?? 0) > 0 ? (
            <Text style={styles.galeriaAyuda}>
              Mantén pulsada una foto para quitarla.
            </Text>
          ) : null}
        </View>

        {renderSection("Lo tuyo", loTuyoItems)}
        {renderSection(
          "Ajustes",
          puedePublicar ? [...organizerItems, ...ajustesItems] : ajustesItems,
        )}

        {/* Solo el administrador ve la moderacion. */}
        {user?.role === "admin"
          ? renderSection("Administración", [
              { label: "Solicitudes de organizador", action: "admin" },
            ])
          : null}

        <Pressable onPress={handleLogout} style={styles.logoutButton}>
          <Text style={styles.logoutText}>Cerrar Sesión</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
  mode: "light" | "dark",
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: "transparent" },
    content: { paddingBottom: Space.lg },
    /* --- Carne de cuenta --- */
    carne: {
      marginHorizontal: Space.lg,
      marginTop: Space.md,
      backgroundColor: colors.background,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: "#0A1E32",
      shadowOpacity: 0.12,
      shadowRadius: 24,
      shadowOffset: { width: 0, height: 10 },
      elevation: 8,
    },
    /** Disco de la camara, pegado a la esquina del avatar. */
    insignia: {
      position: "absolute",
      right: -2,
      bottom: -2,
      width: 24,
      height: 24,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.accent,
      borderWidth: 2,
      borderColor: colors.background,
    },

    /* --- Tus fotos --- */
    galeria: { marginTop: Space.lg },
    galeriaRotulo: {
      ...Type.overline,
      color: colors.secondaryText,
      marginBottom: Space.sm + 2,
      paddingHorizontal: Space.lg,
    },
    galeriaFila: { gap: Space.sm + 2, paddingHorizontal: Space.lg },
    galeriaFoto: {
      width: 96,
      height: 120,
      borderRadius: 16,
      backgroundColor: colors.surfaceAlt,
    },
    galeriaAnadir: {
      width: 96,
      height: 120,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
      borderWidth: 1.5,
      borderStyle: "dashed",
      borderColor: colors.borderStrong,
      backgroundColor: colors.surfaceAlt,
    },
    galeriaAnadirTexto: {
      ...Type.caption,
      fontSize: 11.5,
      fontFamily: Fuente.negrita,
      color: colors.primaryStrong,
    },
    galeriaAyuda: {
      ...Type.caption,
      color: colors.secondaryText,
      paddingHorizontal: Space.lg,
      marginTop: Space.sm,
    },

    carneArriba: {
      flexDirection: "row",
      alignItems: "center",
      gap: Space.md - 2,
      padding: Space.md + 2,
      paddingBottom: Space.md,
    },
    carneAbajo: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: Space.md,
      padding: Space.md + 2,
      paddingTop: Space.md,
    },
    rotuloMono: {
      ...Type.overline,
      fontSize: 9.5,
      letterSpacing: 1.8,
      color: colors.secondaryText,
    },
    estadoTexto: { flex: 1, minWidth: 0 },
    estadoValor: {
      ...Type.caption,
      fontSize: 13,
      fontFamily: Fuente.extra,
      letterSpacing: 0.4,
      marginTop: 5,
    },
    tonoNeutro: { color: colors.heading },
    tonoEspera: { color: colors.warningText },
    tonoBien: { color: colors.success },
    tonoMal: { color: colors.danger },
    estadoDetalle: {
      ...Type.caption,
      fontSize: 11.5,
      color: colors.secondaryText,
      marginTop: 4,
    },
    codigoBloque: { alignItems: "center", gap: 5 },
    codigoTexto: {
      ...Type.overline,
      fontSize: 8.5,
      letterSpacing: 1,
      color: colors.secondaryText,
    },

    /* Perforacion: las muescas van del color de la tarjeta y muerden su borde,
       que es lo que da la ilusion de talon arrancable. */
    perforacion: { flexDirection: "row", alignItems: "center" },
    muesca: {
      width: 16,
      height: 16,
      borderRadius: 8,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
    },
    muescaIzquierda: { marginLeft: -9 },
    muescaDerecha: { marginRight: -9 },
    lineaPerforada: {
      flex: 1,
      borderTopWidth: 1,
      borderStyle: "dashed",
      borderColor: colors.borderStrong,
      marginHorizontal: Space.sm,
    },

    /* --- Progreso de perfil --- */
    completar: {
      marginHorizontal: Space.lg,
      marginTop: Space.md,
      backgroundColor: colors.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      padding: Space.md,
    },
    completarFila: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "baseline",
    },
    completarTitulo: {
      ...Type.bodyStrong,
      fontSize: 15,
      fontFamily: Fuente.extra,
      color: colors.heading,
    },
    completarPorcentaje: {
      ...Type.caption,
      fontSize: 13,
      fontFamily: Fuente.extra,
      color: colors.accentText,
    },
    pista: {
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.border,
      marginTop: Space.sm + 2,
      marginBottom: Space.sm,
      overflow: "hidden",
    },
    avance: {
      height: "100%",
      borderRadius: 3,
      backgroundColor: colors.accent,
    },
    completarAyuda: {
      ...Type.caption,
      color: colors.secondaryText,
    },

    /* --- Accesos rapidos --- */
    rapidos: {
      flexDirection: "row",
      gap: Space.sm + 2,
      marginHorizontal: Space.lg,
      marginTop: Space.md,
    },
    rapido: {
      flex: 1,
      gap: Space.sm + 1,
      backgroundColor: colors.surface,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      padding: Space.md - 2,
    },
    rapidoTexto: {
      ...Type.caption,
      fontSize: 12.5,
      fontFamily: Fuente.negrita,
      color: colors.text,
      lineHeight: 16,
    },

    /* --- Contador de cada fila --- */
    optionDerecha: {
      flexDirection: "row",
      alignItems: "center",
      gap: Space.sm,
    },
    optionContador: {
      ...Type.caption,
      fontSize: 12,
      fontFamily: Fuente.extra,
      color: colors.primaryStrong,
      backgroundColor: colors.primarySoft,
      borderRadius: 999,
      paddingHorizontal: Space.sm + 1,
      paddingVertical: 1,
      overflow: "hidden",
    },

    tarjetaPerfil: {
      marginHorizontal: Space.lg,
      marginTop: Space.md,
      backgroundColor: colors.surface,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      padding: Space.md + 2,
    },
    identidad: {
      flexDirection: "row",
      alignItems: "center",
      gap: Space.md - 2,
    },
    avatar: {
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.accent,
    },
    avatarText: {
      ...Type.bodyStrong,
      fontSize: 19,
      fontFamily: Fuente.extra,
      color: "#FFFFFF",
    },
    identidadTexto: { flex: 1, minWidth: 0 },
    name: {
      ...Type.title,
      fontFamily: Fuente.extra,
      color: colors.heading,
    },
    email: {
      ...Type.caption,
      color: colors.secondaryText,
      marginTop: 1,
    },
    cifras: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: Space.md,
      // El hueco superior lo pone la banda; ver `alturaBanda`.
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    cifra: { flex: 1, alignItems: "center" },
    separadorCifras: {
      width: StyleSheet.hairlineWidth,
      alignSelf: "stretch",
      backgroundColor: colors.border,
    },
    statValue: {
      color: colors.accentText,
      fontSize: 22,
      fontWeight: "900",
      fontFamily: Fuente.extra,
    },
    statLabel: { color: colors.secondaryText, fontSize: 12, marginTop: 4 },
    section: { paddingHorizontal: 20, marginTop: 16 },
    sectionTitle: {
      color: colors.heading,
      fontSize: 14,
      fontWeight: "800",
      fontFamily: Fuente.extra,
      marginBottom: 10,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    option: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 14,
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 8,
      paddingHorizontal: 14,
      paddingVertical: 14,
      borderColor: colors.border,
      borderWidth: 1,
    },
    optionText: {
      color: colors.heading,
      fontSize: 15,
      fontWeight: "600",
      fontFamily: Fuente.semi,
      flexShrink: 1,
      flexWrap: "wrap",
    },
    optionArrow: { color: colors.secondaryText, fontSize: 18 },
    logoutButton: {
      alignItems: "center",
      backgroundColor: colors.dangerSoft,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      marginHorizontal: 20,
      marginTop: 12,
      paddingVertical: 14,
    },
    logoutText: {
      color: colors.danger,
      fontSize: 15,
      fontWeight: "700",
      fontFamily: Fuente.negrita,
    },
  });
