/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { DarkTheme as NavigationDarkThemeBase, DefaultTheme as NavigationDefaultTheme, Theme } from "@react-navigation/native";
import { Platform } from "react-native";

const tintColorLight = "#146C94";
const tintColorDark = "#A2D2FF";

/**
 * Paleta de EventosManta: blanco hueso dominante, celeste donde antes habia
 * cafe, y coral calido en los botones.
 *
 * Colores de marca: fondo blanco, azul carbon para titulares y coral para
 * etiquetas y llamadas a la accion.
 *
 * Los dos de marca son **demasiado claros para llevar texto**, asi que cada uno
 * tiene su variante legible y ambos conviven:
 *
 *   #A2D2FF -> 1.48:1 sobre el fondo. Como icono no se ve. Para iconos y
 *              pestanas se usa #146C94 (5.42:1), mismo tiro cian.
 *   #E63946 -> 4.17:1 con blanco encima, justo por debajo del minimo. Los
 *              botones usan #D64040 (4.50:1), visualmente casi identico.
 *
 * Los ratios anotados son contraste WCAG 2.1 calculado sobre los hex exactos.
 * La regla que ordena la paleta: **el color claro decora, el oscuro comunica**.
 */
export const AppThemeColors = {
  light: {
    /** Titulares. Celeste al fondo de su escala: 10.84:1 sobre el fondo. */
    heading: "#16212E",
    /**
     * Celeste claro de marca (#A2D2FF). **Solo relleno**: sobre el fondo da
     * 1.48:1, asi que como icono o texto seria invisible. Con texto oscuro
     * encima da 7.32:1, que es como debe usarse: etiquetas, chips, franjas.
     */
    primary: "#A2D2FF",
    /** El celeste legible: iconos, pestanas, enlaces, flechas. 5.42:1. */
    primaryStrong: "#146C94",
    /** Relleno de botones principales. Blanco encima: 4.97:1. */
    accent: "#D64040",
    /** Coral como texto sobre fondo claro: 5.28:1. Precios, importes. */
    accentText: "#D64040",
    /** Coral de marca (#E63946). Decorativo: con blanco encima solo da 4.17:1. */
    accentSoft: "#F2685F",
    success: "#2E7D32",
    danger: "#B00020",
    /**
     * Fondos suaves de estado. Solo llevan texto en su color «fuerte»
     * correspondiente, nunca blanco.
     */
    primarySoft: "#EEF4FB",
    successSoft: "#E8F5EC",
    dangerSoft: "#FDECEA",
    warningSoft: "#FFF6E5",
    /**
     * Ambar legible para estados en espera («en revision»).
     *
     * La paleta tenia el relleno suave pero ningun tono con el que escribir
     * encima: no habia forma de rotular un estado pendiente sin incumplir.
     * 5.75:1 sobre el fondo claro.
     */
    warningText: "#8A5D0F",
    /** Velo de los selectores modales. */
    overlay: "rgba(20,22,26,0.45)",
    /** Blanco hueso: evita el blanco puro y cansa menos la vista. */
    background: "#FFFFFF",
    /** Las tarjetas destacan en blanco puro sobre el hueso. */
    surface: "rgba(255,255,255,0.82)",
    /** Divisores. Decorativo: no sirve para bordes con significado. */
    border: "#E3EAF2",
    /** Bordes de campos y controles: 3.07:1, el minimo que exige WCAG. */
    borderStrong: "#8E8E88",
    /**
     * Texto que va **encima** de un relleno de `heading`.
     *
     * No vale usar blanco fijo: en modo oscuro `heading` es un celeste muy
     * claro, y el blanco encima daba 1.12:1 —ilegible—. Este token se invierte
     * con el tema, de modo que el relleno siempre lleva su opuesto.
     */
    onHeading: "#FFFFFF",
    /** Lo mismo para los rellenos de `primaryStrong`. */
    onPrimaryStrong: "#FFFFFF",
    inputBackground: "#F1F5F9",
    /** Fondo de las filas del listado. Azul muy claro, como la referencia. */
    surfaceAlt: "rgba(238,244,251,0.78)",
    /** Fondo del buscador y de la pildora de ubicacion. */
    searchBackground: "rgba(241,245,249,0.80)",
    /** Texto secundario y placeholders: 4.98:1. */
    /**
     * Texto pequeno que cae **directamente sobre la fotografia de fondo**, sin
     * tarjeta debajo: los contadores de resultados y los enlaces de seccion.
     *
     * Es el gris mas oscuro de la paleta porque la foto tratada baja hasta 0.26
     * de luminancia, y ese suelo es el que permite que la fotografia se vea de
     * verdad. Cualquier gris mas claro incumple ahi. Dentro de una tarjeta no
     * hace falta: la superficie sube el fondo muy por encima.
     */
    secondaryOnPhoto: "#16212E",
    secondaryText: "#5D646F",
    /** Gris carbon: 10.61:1, pasa AAA con holgura. */
    text: "#3D4653",
    cardShadow: "rgba(10,61,82,0.10)",
  },
  dark: {
    heading: "#E8F4FF",
    /** En oscuro el celeste claro si es legible: 11.38:1. */
    primary: "#A2D2FF",
    primaryStrong: "#7FC4E8",
    /** Mismo relleno que en claro: el blanco encima sigue dando 4.97:1. */
    accent: "#D64040",
    /** En oscuro se invierte: el coral claro es el legible (7.98:1). */
    accentText: "#FF8A8A",
    accentSoft: "#FF8A8A",
    success: "#6FCF97",
    danger: "#FF8A80",
    primarySoft: "rgba(162,210,255,0.14)",
    successSoft: "rgba(111,207,151,0.16)",
    dangerSoft: "rgba(255,138,138,0.16)",
    warningSoft: "rgba(255,193,102,0.16)",
    /** El mismo papel, invertido: 9.19:1 sobre el fondo oscuro. */
    warningText: "#E0B24E",
    overlay: "rgba(0,0,0,0.55)",
    background: "#14161A",
    surface: "rgba(30,33,38,0.82)",
    border: "#2F333A",
    borderStrong: "#4B5058",
    /**
     * Texto que va **encima** de un relleno de `heading`.
     *
     * No vale usar blanco fijo: en modo oscuro `heading` es un celeste muy
     * claro, y el blanco encima daba 1.12:1 —ilegible—. Este token se invierte
     * con el tema, de modo que el relleno siempre lleva su opuesto.
     */
    onHeading: "#14161A",
    /** Lo mismo para los rellenos de `primaryStrong`. */
    onPrimaryStrong: "#14161A",
    inputBackground: "#262A30",
    surfaceAlt: "rgba(30,34,41,0.78)",
    searchBackground: "rgba(38,42,48,0.80)",
    /**
     * Texto pequeno que cae **directamente sobre la fotografia de fondo**, sin
     * tarjeta debajo: los contadores de resultados y los enlaces de seccion.
     *
     * Es mas oscuro que `secondaryText` porque la foto tratada baja hasta 0.45
     * de luminancia, y ahi el gris normal se queda en 4.1:1. Dentro de una
     * tarjeta no hace falta: la superficie sube el fondo muy por encima.
     */
    secondaryOnPhoto: "#A4A49E",
    secondaryText: "#A4A49E",
    text: "#ECECE8",
    cardShadow: "rgba(0,0,0,0.35)",
  },
};

export const AppColors = AppThemeColors.light;

export const NavigationLightTheme: Theme = {
  ...NavigationDefaultTheme,
  colors: {
    ...NavigationDefaultTheme.colors,
    // Transparente a proposito: React Navigation pinta este color en cada
    // escena, y con un valor opaco tapaba la fotografia de fondo de la
    // aplicacion. El color de fondo lo pone `AppBackground`.
    background: "transparent",
    card: AppThemeColors.light.surface,
    text: AppThemeColors.light.text,
    border: AppThemeColors.light.border,
    // La navegacion se tine de celeste; el coral queda reservado a los botones.
    primary: AppThemeColors.light.primaryStrong,
    notification: AppThemeColors.light.accent,
  },
};

export const NavigationDarkTheme: Theme = {
  ...NavigationDarkThemeBase,
  colors: {
    ...NavigationDarkThemeBase.colors,
    background: "transparent",
    card: AppThemeColors.dark.surface,
    text: AppThemeColors.dark.text,
    border: AppThemeColors.dark.border,
    primary: AppThemeColors.dark.primary,
    notification: AppThemeColors.dark.accentText,
  },
};

export const Colors = {
  light: {
    text: AppThemeColors.light.text,
    background: AppThemeColors.light.background,
    tint: tintColorLight,
    icon: AppThemeColors.light.secondaryText,
    tabIconDefault: AppThemeColors.light.secondaryText,
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: AppThemeColors.dark.text,
    background: AppThemeColors.dark.background,
    tint: tintColorDark,
    icon: AppThemeColors.dark.secondaryText,
    tabIconDefault: AppThemeColors.dark.secondaryText,
    tabIconSelected: tintColorDark,
  },
};

/**
 * Escala tipografica.
 *
 * En una interfaz sin iconos la tipografia carga con todo el peso de la
 * jerarquia, asi que los tamanos no se eligen sueltos: se toman de aqui. La
 * escala sube en saltos perceptibles (12 · 14 · 16 · 20 · 26 · 34 · 48) para
 * que dos niveles contiguos nunca se confundan.
 */
/**
 * Familias de Plus Jakarta Sans, una por peso.
 *
 * Las fuentes personalizadas no sintetizan negritas como la del sistema: pedir
 * `fontWeight: "800"` sobre una familia que solo trae el peso normal da un
 * texto redondo, no uno grueso. Por eso cada peso tiene su archivo y en la app
 * el peso y la familia viajan siempre juntos.
 */
export const Fuente = {
  ligera: "PlusJakartaSans_300Light",
  normal: "PlusJakartaSans_400Regular",
  media: "PlusJakartaSans_500Medium",
  semi: "PlusJakartaSans_600SemiBold",
  negrita: "PlusJakartaSans_700Bold",
  extra: "PlusJakartaSans_800ExtraBold",
} as const;

/** Peso numerico -> familia. Lo usa la interfaz para no desparejarlos. */
export const FamiliaPorPeso: Record<string, string> = {
  "300": Fuente.ligera,
  "400": Fuente.normal,
  "500": Fuente.media,
  "600": Fuente.semi,
  "700": Fuente.negrita,
  "800": Fuente.extra,
  // Plus Jakarta Sans no llega a 900; el peso mas alto que existe es 800.
  "900": Fuente.extra,
};

/**
 * Escala tipografica.
 *
 * Los tamanos crecen en saltos amplios para que la jerarquia se lea de un
 * vistazo, y el espaciado entre letras se cierra a medida que el texto crece:
 * a tamano grande el espaciado por defecto abre demasiado las palabras.
 */
export const Type = {
  /** Rotulos en versalitas: categorias, estados, pies de tarjeta. */
  overline: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "800" as const,
    fontFamily: Fuente.extra,
    letterSpacing: 1.4,
  },
  /** Etiquetas, distancias, notas al pie. */
  caption: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "600" as const,
    fontFamily: Fuente.semi,
    letterSpacing: 0.1,
  },
  /** Texto secundario y descripciones. */
  body: {
    fontSize: 14.5,
    lineHeight: 22,
    fontWeight: "400" as const,
    fontFamily: Fuente.normal,
    letterSpacing: 0,
  },
  /** Texto principal y botones. */
  bodyStrong: {
    fontSize: 16,
    lineHeight: 23,
    fontWeight: "600" as const,
    fontFamily: Fuente.semi,
    letterSpacing: -0.1,
  },
  /** Titulo de tarjeta. */
  title: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "700" as const,
    fontFamily: Fuente.negrita,
    letterSpacing: -0.4,
  },
  /** Cabecera de seccion. */
  heading: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "800" as const,
    fontFamily: Fuente.extra,
    letterSpacing: -0.6,
  },
  /** Cabecera de pantalla. */
  display: {
    fontSize: 34,
    lineHeight: 39,
    fontWeight: "800" as const,
    fontFamily: Fuente.extra,
    letterSpacing: -1.1,
  },
  /** Marca y cifras grandes. */
  hero: {
    fontSize: 48,
    lineHeight: 56,
    fontWeight: "800" as const,
    fontFamily: Fuente.extra,
    letterSpacing: -1.8,
  },
};

/** Ritmo de espaciado. Todo margen y relleno sale de aqui. */
export const Space = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Glyph = {
  chevron: "›", // ›  navegacion entre menus
  back: "‹", // ‹  volver
  plus: "+",
  minus: "−", // −  menos tipografico, no guion
  close: "×", // ×
  check: "✓", // ✓
  bullet: "•", // •  separador entre datos
  arrow: "→", // →
  heart: "♥", // ♥  guardado
  heartOutline: "♡", // ♡
  star: "★", // ★
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: "system-ui",
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: "ui-serif",
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: "ui-rounded",
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded:
      "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
