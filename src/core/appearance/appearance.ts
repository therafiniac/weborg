import type { CSSProperties } from "react";

import { isRecord } from "@/core/storage/guards";

import { fontFamilyCss } from "./fonts";

/** Follow the background: dark shadows on dark ones, light glows on light. */
export const TEXT_SHADOWS = {
  none: undefined,
  soft: "var(--backdrop-shadow-soft)",
  strong: "var(--backdrop-shadow-strong)",
} as const;

export const THEMES = ["dark", "light", "system"] as const;
export type ThemeChoice = (typeof THEMES)[number];
export type ResolvedTheme = Exclude<ThemeChoice, "system">;

export type TextShadow = keyof typeof TEXT_SHADOWS;

const WIDGET_SURFACES = ["glass", "solid", "outline", "plain"] as const;
export type WidgetSurface = (typeof WIDGET_SURFACES)[number];

/** Global look for every widget (layer 2 in docs/ARCHITECTURE.md §6). */
export interface Appearance {
  /** "system" follows the computer's light or dark setting. */
  theme: ThemeChoice;
  /** Text follows the background: white on dark, near-black on light. */
  textColourAuto: boolean;
  /** Font preset key or custom font name; "" = system default. */
  fontFamily: string;
  /** 0 = each widget's own weight. */
  fontWeight: number;
  /** Used when textColourAuto is off. */
  textColour: string;
  /** Unset keeps each widget's regular text colour on hover. */
  textHoverColour?: string;
  textShadow: TextShadow;
  /** Percent, 50-200. Scales all widget text. */
  textScale: number;
  /** px between widgets and the screen edge. */
  edgePadding: number;
  /** px between widgets in the same position. */
  widgetSpacing: number;
  /** Unset keeps each widget's original surface. */
  widgetSurface?: WidgetSurface;
}

export const defaultAppearance: Appearance = {
  theme: "system",
  textColourAuto: true,
  fontFamily: "",
  fontWeight: 0,
  textColour: "#ffffff",
  textShadow: "soft",
  textScale: 100,
  edgePadding: 24,
  widgetSpacing: 16,
};

/** Per-widget overrides (layer 3). Unset fields use the global appearance. */
export interface WidgetDisplay {
  fontFamily?: string;
  fontWeight?: number;
  /** Percent of the global text size, 50-300. */
  scale?: number;
  colour?: string;
  hoverColour?: string;
  surface?: WidgetSurface;
}

export function normalizeAppearance(value: unknown): Appearance {
  if (!isRecord(value)) return defaultAppearance;
  const d = defaultAppearance;
  const textColour = normalizeColour(value.textColour) ?? d.textColour;
  const textHoverColour = normalizeColour(value.textHoverColour);
  const widgetSurface = normalizeWidgetSurface(value.widgetSurface);
  return {
    theme: (THEMES as readonly unknown[]).includes(value.theme)
      ? (value.theme as ThemeChoice)
      : d.theme,
    // Saved before themes: white was the default, so it means automatic
    textColourAuto:
      typeof value.textColourAuto === "boolean"
        ? value.textColourAuto
        : textColour.toLowerCase() === "#ffffff",
    fontFamily: str(value.fontFamily, d.fontFamily),
    fontWeight: num(value.fontWeight, 0, 900, d.fontWeight),
    textColour,
    ...(textHoverColour ? { textHoverColour } : {}),
    textShadow: Object.hasOwn(TEXT_SHADOWS, String(value.textShadow))
      ? (value.textShadow as TextShadow)
      : d.textShadow,
    textScale: num(value.textScale, 50, 200, d.textScale),
    edgePadding: num(value.edgePadding, 0, 200, d.edgePadding),
    widgetSpacing: num(value.widgetSpacing, 0, 120, d.widgetSpacing),
    ...(widgetSurface ? { widgetSurface } : {}),
  };
}

export function normalizeDisplay(value: unknown): WidgetDisplay {
  if (!isRecord(value)) return {};
  const display: WidgetDisplay = {};
  if (typeof value.fontFamily === "string" && value.fontFamily.trim())
    display.fontFamily = value.fontFamily;
  if (typeof value.fontWeight === "number")
    display.fontWeight = num(value.fontWeight, 100, 900, 400);
  if (typeof value.scale === "number")
    display.scale = num(value.scale, 50, 300, 100);
  const c = normalizeColour(value.colour);
  if (c) display.colour = c;
  const hover = normalizeColour(value.hoverColour);
  if (hover) display.hoverColour = hover;
  const surface = normalizeWidgetSurface(value.surface);
  if (surface) display.surface = surface;
  return display;
}

function normalizeWidgetSurface(value: unknown): WidgetSurface | undefined {
  return WIDGET_SURFACES.find((surface) => surface === value);
}

/** Variables on the dashboard root. */
export function appearanceVars(appearance: Appearance): CSSProperties {
  const vars: Record<string, string> = {
    "--dashboard-text": appearance.textColourAuto
      ? "var(--backdrop-text)"
      : appearance.textColour,
    "--dashboard-scale": String(appearance.textScale / 100),
    "--edge-padding": `${appearance.edgePadding}px`,
    "--widget-spacing": `${appearance.widgetSpacing}px`,
  };
  const font = fontFamilyCss(appearance.fontFamily);
  if (font) vars["--dashboard-font"] = font;
  if (appearance.fontWeight)
    vars["--dashboard-weight"] = String(appearance.fontWeight);
  const shadow = TEXT_SHADOWS[appearance.textShadow];
  if (shadow) vars["--dashboard-shadow"] = shadow;
  return vars as CSSProperties;
}

/** Variables on one widget's wrapper; only overrides that are set. */
export function displayVars(display: WidgetDisplay): CSSProperties {
  const vars: Record<string, string> = {};
  const font = display.fontFamily
    ? fontFamilyCss(display.fontFamily)
    : undefined;
  if (font) vars["--widget-font"] = font;
  if (display.fontWeight) vars["--widget-weight"] = String(display.fontWeight);
  if (display.scale) vars["--widget-scale"] = String(display.scale / 100);
  if (display.colour) vars["--widget-colour"] = display.colour;
  if (display.hoverColour) vars["--widget-hover-colour"] = display.hoverColour;
  return vars as CSSProperties;
}

function str(value: unknown, fallback: string) {
  return typeof value === "string" ? value : fallback;
}

function num(value: unknown, min: number, max: number, fallback: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;
}

export function normalizeColour(value: unknown): string | undefined {
  return typeof value === "string" && /^#[\da-f]{6}$/i.test(value)
    ? value
    : undefined;
}
