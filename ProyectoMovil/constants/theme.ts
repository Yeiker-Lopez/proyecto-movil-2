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
 * Colores de marca: fondo #F7F7F2, celeste #A2D2FF, coral #E63946.
 *
 * Los dos de marca son **demasiado claros para llevar texto**, asi que cada uno
 * tiene su variante legible y ambos conviven:
 *
 *   #A2D2FF -> 1.48:1 sobre el fondo. Como icono no se ve. Para iconos y
 *              pestanas se usa #146C94 (5.42:1), mismo tiro cian.
 *   #E63946 -> 4.17:1 con blanco encima, justo por debajo del minimo. Los
 *              botones usan #D62839 (4.97:1), visualmente casi identico.
 *
 * Los ratios anotados son contraste WCAG 2.1 calculado sobre los hex exactos.
 * La regla que ordena la paleta: **el color claro decora, el oscuro comunica**.
 */
export const AppThemeColors = {
  light: {
    /** Titulares. Celeste al fondo de su escala: 10.84:1 sobre el fondo. */
    heading: "#0A3D52",
    /**
     * Celeste claro de marca (#A2D2FF). **Solo relleno**: sobre el fondo da
     * 1.48:1, asi que como icono o texto seria invisible. Con texto oscuro
     * encima da 7.32:1, que es como debe usarse: etiquetas, chips, franjas.
     */
    primary: "#A2D2FF",
    /** El celeste legible: iconos, pestanas, enlaces, flechas. 5.42:1. */
    primaryStrong: "#146C94",
    /** Relleno de botones principales. Blanco encima: 4.97:1. */
    accent: "#D62839",
    /** Coral como texto sobre fondo claro: 5.28:1. Precios, importes. */
    accentText: "#C42836",
    /** Coral de marca (#E63946). Decorativo: con blanco encima solo da 4.17:1. */
    accentSoft: "#E63946",
    success: "#2E7D32",
    danger: "#B00020",
    /**
     * Fondos suaves de estado. Solo llevan texto en su color «fuerte»
     * correspondiente, nunca blanco.
     */
    primarySoft: "#E8F4FF",
    successSoft: "#E8F5EC",
    dangerSoft: "#FDECEA",
    warningSoft: "#FFF6E5",
    /** Velo de los selectores modales. */
    overlay: "rgba(20,22,26,0.45)",
    /** Blanco hueso: evita el blanco puro y cansa menos la vista. */
    background: "#F7F7F2",
    /** Las tarjetas destacan en blanco puro sobre el hueso. */
    surface: "#FFFFFF",
    /** Divisores. Decorativo: no sirve para bordes con significado. */
    border: "#E4E4DE",
    /** Bordes de campos y controles: 3.07:1, el minimo que exige WCAG. */
    borderStrong: "#8E8E88",
    inputBackground: "#FFFFFF",
    /** Texto secundario y placeholders: 4.98:1. */
    secondaryText: "#6B6B66",
    /**
     * Degradado claro arriba y oscuro abajo. No es estetico: el buscador y el
     * texto pequeno caen abajo, donde el celeste da 5.83:1 con blanco.
     */
    headerStart: "#2E86AB",
    headerEnd: "#146C94",
    /** Gris carbon: 10.61:1, pasa AAA con holgura. */
    text: "#3A3A38",
    cardShadow: "rgba(10,61,82,0.10)",
  },
  dark: {
    heading: "#E8F4FF",
    /** En oscuro el celeste claro si es legible: 11.38:1. */
    primary: "#A2D2FF",
    primaryStrong: "#7FC4E8",
    /** Mismo relleno que en claro: el blanco encima sigue dando 4.97:1. */
    accent: "#D62839",
    /** En oscuro se invierte: el coral claro es el legible (7.98:1). */
    accentText: "#FF8A8A",
    accentSoft: "#FF8A8A",
    success: "#6FCF97",
    danger: "#FF8A80",
    primarySoft: "rgba(162,210,255,0.14)",
    successSoft: "rgba(111,207,151,0.16)",
    dangerSoft: "rgba(255,138,138,0.16)",
    warningSoft: "rgba(255,193,102,0.16)",
    overlay: "rgba(0,0,0,0.55)",
    background: "#14161A",
    surface: "#1E2126",
    border: "#2F333A",
    borderStrong: "#4B5058",
    inputBackground: "#262A30",
    secondaryText: "#A4A49E",
    headerStart: "#123A4C",
    headerEnd: "#0C2733",
    text: "#ECECE8",
    cardShadow: "rgba(0,0,0,0.35)",
  },
};

export const AppColors = AppThemeColors.light;

export const NavigationLightTheme: Theme = {
  ...NavigationDefaultTheme,
  colors: {
    ...NavigationDefaultTheme.colors,
    background: AppThemeColors.light.background,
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
    background: AppThemeColors.dark.background,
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
export const Type = {
  /** Etiquetas, distancias, notas al pie. */
  caption: { fontSize: 12, lineHeight: 16, fontWeight: "600" as const },
  /** Texto secundario y descripciones. */
  body: { fontSize: 14, lineHeight: 20, fontWeight: "400" as const },
  /** Texto principal y botones. */
  bodyStrong: { fontSize: 16, lineHeight: 22, fontWeight: "600" as const },
  /** Titulo de tarjeta. */
  title: { fontSize: 20, lineHeight: 26, fontWeight: "700" as const },
  /** Cabecera de seccion. */
  heading: { fontSize: 26, lineHeight: 32, fontWeight: "800" as const },
  /** Cabecera de pantalla. */
  display: { fontSize: 34, lineHeight: 40, fontWeight: "800" as const },
  /** Marca y cifras del teclado numerico. */
  hero: { fontSize: 48, lineHeight: 56, fontWeight: "300" as const },
};

/**
 * Espaciado en multiplos de 4.
 *
 * El aire es el recurso principal de un diseno minimalista: separar con
 * espacio en lugar de con lineas y cajas es lo que lo hace respirar.
 */
export const Space = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

/**
 * Caracteres que sustituyen a los iconos.
 *
 * Toda la interfaz es tipografica: no se importa ninguna libreria de iconos.
 * Centralizarlos aqui evita que cada pantalla invente su propio simbolo y
 * permite cambiarlos en un sitio.
 */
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
