/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { DarkTheme as NavigationDarkThemeBase, DefaultTheme as NavigationDefaultTheme, Theme } from "@react-navigation/native";
import { Platform } from "react-native";

const tintColorLight = "#c75b39";
const tintColorDark = "#fff";

export const AppThemeColors = {
  light: {
    primary: "#3a2a1f",
    accent: "#c85c33",
    success: "#718a6f",
    danger: "#a43f2a",
    background: "#f7ede6",
    surface: "#fff3eb",
    border: "#dcc2aa",
    inputBackground: "#f3e5d8",
    secondaryText: "#6b5545",
    headerStart: "#6a4f3f",
    headerEnd: "#c78e72",
    text: "#2b1f18",
    cardShadow: "rgba(51,35,24,0.14)",
  },
  dark: {
    primary: "#f3e0d4",
    accent: "#e48e5e",
    success: "#89a17d",
    danger: "#e07a60",
    background: "#11100d",
    surface: "#26201b",
    border: "#40342c",
    inputBackground: "#30261d",
    secondaryText: "#c2b2a3",
    headerStart: "#1f1a16",
    headerEnd: "#503f2f",
    text: "#f5ede6",
    cardShadow: "rgba(0,0,0,0.32)",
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
    primary: AppThemeColors.light.accent,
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
    primary: AppThemeColors.dark.accent,
    notification: AppThemeColors.dark.accent,
  },
};

export const Colors = {
  light: {
    text: "#11181C",
    background: "#fff",
    tint: tintColorLight,
    icon: "#687076",
    tabIconDefault: "#687076",
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: "#ECEDEE",
    background: "#151718",
    tint: tintColorDark,
    icon: "#9BA1A6",
    tabIconDefault: "#9BA1A6",
    tabIconSelected: tintColorDark,
  },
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
