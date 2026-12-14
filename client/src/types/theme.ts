import type { RGB } from "../utils/colorEngine";
export type { RGB };

export type ThemeLevel = 1 | 2 | 3;

export interface AmbientPalette {
  primaryRgb: RGB;
  secondaryRgb: RGB;
  ambientBg: string;              // Base dark atmosphere background
  ambientSurface: string;         // Header/sidebar/cards background
  ambientSurfaceRaised: string;   // Gem details panel / drawer background
  ambientAccent: string;          // Vibrant brand/place accent
  ambientAccentMuted: string;     // Soft accent for tags/chips
  ambientBorder: string;          // Delicate tinted border
  ambientGlow: string;            // Ambient radial wash glow color
  ambientText: string;            // Primary text (cream/white)
  ambientTextMuted: string;       // Secondary text
  ambientSvgColor: string;        // Category SVG artwork stroke/fill color
}

export interface AmbientThemeState {
  level: ThemeLevel;
  activeCategory: string;
  selectedGemId: string | number | null;
  palette: AmbientPalette;
  isTransitioning: boolean;
  surpriseMeActive: boolean;
}

export type ThemeMode = "dark" | "light";

/** Baseline Level 1 Default Localore Theme — Pure Monochrome Crisp Black */
export const DEFAULT_AMBIENT_PALETTE: AmbientPalette = {
  primaryRgb: [250, 250, 250],       // #FAFAFA crisp white accent
  secondaryRgb: [161, 161, 170],     // #A1A1AA zinc
  ambientBg: "#09090B",
  ambientSurface: "#121215",
  ambientSurfaceRaised: "#1A1A1F",
  ambientAccent: "#FAFAFA",
  ambientAccentMuted: "rgba(250, 250, 250, 0.12)",
  ambientBorder: "#222226",
  ambientGlow: "rgba(250, 250, 250, 0.08)",
  ambientText: "#FAFAFA",
  ambientTextMuted: "#8E8E93",
  ambientSvgColor: "rgba(250, 250, 250, 0.06)",
};

/** Baseline Level 1 Light Theme — Warm Stone Monochrome */
export const LIGHT_AMBIENT_PALETTE: AmbientPalette = {
  primaryRgb: [17, 17, 19],          // #111113 deep ink accent
  secondaryRgb: [82, 82, 91],        // #52525B zinc
  ambientBg: "#F7F6F2",
  ambientSurface: "#FFFFFF",
  ambientSurfaceRaised: "#ECEAE2",
  ambientAccent: "#111113",
  ambientAccentMuted: "rgba(17, 17, 19, 0.08)",
  ambientBorder: "#D6D3C9",
  ambientGlow: "rgba(17, 17, 19, 0.06)",
  ambientText: "#111113",
  ambientTextMuted: "#52525B",
  ambientSvgColor: "rgba(17, 17, 19, 0.05)",
};
