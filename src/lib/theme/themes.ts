export type ThemeId = "monochrome" | "graphite";

export interface ThemeDef {
  id: ThemeId;
  name: string;
  description: string;
  swatch: string[]; // hex previews
  vars: {
    background: string;
    foreground: string;
    card: string;
    primary: string;
    primaryForeground: string;
    accent1: string; // maps to --enma-purple
    accent1Glow: string;
    accent2: string; // maps to --enma-gold
    accent2Glow: string;
    ring: string;
  };
}

export const THEMES: Record<ThemeId, ThemeDef> = {
  graphite: {
    id: "graphite",
    name: "Graphite",
    description: "A softer charcoal surface with satin silver edges",
    swatch: ["#0d0d0d", "#171717", "#999999", "#ececec"],
    vars: {
      background: "0 0% 6%",
      foreground: "0 0% 93%",
      card: "0 0% 10%",
      primary: "0 0% 96%",
      primaryForeground: "0 0% 7%",
      accent1: "0 0% 66%",
      accent1Glow: "0 0% 76%",
      accent2: "0 0% 70%",
      accent2Glow: "0 0% 82%",
      ring: "0 0% 78%",
    },
  },
  monochrome: {
    id: "monochrome",
    name: "Black glass",
    description: "Smoked glass, white type and silver reflections",
    swatch: ["#080808", "#252525", "#aaaaaa", "#ffffff"],
    vars: {
      background: "0 0% 0%",
      foreground: "0 0% 95%",
      card: "0 0% 6%",
      primary: "0 0% 100%",
      primaryForeground: "0 0% 0%",
      accent1: "0 0% 75%",
      accent1Glow: "0 0% 85%",
      accent2: "0 0% 70%",
      accent2Glow: "0 0% 88%",
      ring: "0 0% 100%",
    },
  },

};

export const THEME_LIST = Object.values(THEMES);

export const DEFAULT_THEME: ThemeId = "monochrome";
