import type { CSSProperties } from "react";

import {
  normalizeColour,
  type WidgetDisplay,
} from "@/core/appearance/appearance";

export interface LinkStyle {
  /** "plain": text links. "tiles": styled cards. */
  mode: "plain" | "tiles";
  tileWidth: number;
  tileHeight: number;
  gap: number;
  background: string;
  /** 0-100 */
  backgroundOpacity: number;
  blur: number;
  radius: number;
  borderColour: string;
  /** 0-100 */
  borderOpacity: number;
  /** 0-100 */
  shadow: number;
  textColour: string;
  textColourAuto?: boolean;
  textHoverColour?: string;
  fontSize: number;
  fontWeight: number;
  iconSize: number;
  showNames: boolean;
  accent: string;
  hoverLift: boolean;
  hoverGlow: boolean;
  hoverShine: boolean;
}

export const glassPreset: LinkStyle = {
  mode: "tiles",
  tileWidth: 128,
  tileHeight: 48,
  gap: 16,
  background: "#1e1e2e",
  backgroundOpacity: 70,
  blur: 12,
  radius: 16,
  borderColour: "#cdd6f4",
  borderOpacity: 16,
  shadow: 50,
  textColour: "#cdd6f4",
  fontSize: 13,
  fontWeight: 600,
  iconSize: 18,
  showNames: true,
  accent: "#cba6f7",
  hoverLift: true,
  hoverGlow: true,
  hoverShine: true,
};

export const plainPreset: LinkStyle = {
  ...glassPreset,
  mode: "plain",
  fontSize: 15,
  fontWeight: 500,
  textColour: "#ffffff",
  hoverGlow: false,
  hoverShine: false,
};

export const PRESETS = { plain: plainPreset, glass: glassPreset } as const;

export const usesDefaultLinkTextColour = (style: LinkStyle) =>
  style.textColourAuto ??
  (style.textColour.toLowerCase() === glassPreset.textColour ||
    style.textColour.toLowerCase() === plainPreset.textColour);

/** Fill in fields missing from older saved data. */
export function resolveStyle(style?: Partial<LinkStyle>): LinkStyle {
  const { textHoverColour, ...saved } = style ?? {};
  const hover = normalizeColour(textHoverColour);
  return {
    ...glassPreset,
    ...saved,
    ...(hover ? { textHoverColour: hover } : {}),
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  let value = hex.trim().replace(/^#/, "");
  if (value.length === 3) value = value.replace(/./g, (c) => c + c);
  const a = round(Math.min(1, Math.max(0, alpha)));
  if (!/^[\da-f]{6}$/i.test(value)) return `rgba(0, 0, 0, ${a})`;
  const n = parseInt(value, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/**
 * A colour with opacity. The preset's own default colours become theme
 * tokens, so untouched tiles turn light in the light theme; colours the
 * user picked are used as chosen.
 */
function tint(hex: string, alpha: number, preset: string, token: string) {
  return hex.toLowerCase() === preset.toLowerCase()
    ? `rgb(var(${token}) / ${round(Math.min(1, Math.max(0, alpha)))})`
    : hexToRgba(hex, alpha);
}

/**
 * One shadow layer. Colour and strength come from the theme
 * (--shadow-rgb, --shadow-strength): a soft purple-grey in light, a deeper
 * blue-black in dark, where shadows need more weight to show at all.
 */
function shadowLayer(geometry: string, alpha: number): string {
  return `${geometry} rgb(var(--shadow-rgb) / calc(${round(alpha)} * var(--shadow-strength)))`;
}

/** CSS variables read by Links.css. */
export function styleVars(
  style: LinkStyle,
  columns: number,
  display: WidgetDisplay = {},
): CSSProperties {
  const bg = style.backgroundOpacity / 100;
  const shadow = style.shadow / 50;
  const fill = (alpha: number) =>
    tint(style.background, alpha, glassPreset.background, "--tile-rgb");
  const defaultText =
    style.mode === "plain" ? "var(--backdrop-text)" : "var(--tile-text)";
  return {
    "--links-columns": String(Math.max(1, Math.round(columns))),
    "--links-tile-width": `${style.tileWidth}px`,
    "--links-tile-height": `${style.tileHeight}px`,
    "--links-gap": `${style.gap}px`,
    // Tabs layout: tabs and panel share a lighter glass so tiles stand out
    "--links-panel-bg": fill(bg * 0.55),
    "--links-bg": `linear-gradient(145deg, ${fill(bg)}, ${fill(bg * 0.75)})`,
    "--links-blur": `${style.blur}px`,
    "--links-radius": `${style.radius}px`,
    "--links-border": tint(
      style.borderColour,
      style.borderOpacity / 100,
      glassPreset.borderColour,
      "--tile-border-rgb",
    ),
    // Layered and faint: a tight contact shadow plus a soft ambient one,
    // tinted and scaled per theme (see shadowLayer)
    "--links-shadow": [
      shadowLayer("0 1px 2px", 0.06 * shadow),
      shadowLayer("0 2px 6px", 0.05 * shadow),
      shadowLayer("0 8px 20px -6px", 0.08 * shadow),
    ].join(", "),
    // Tabs panel: only below. Negative spread keeps the blur from rising
    // above the top edge, where it would draw a seam under the tabs.
    "--links-panel-shadow": [
      shadowLayer("0 16px 28px -12px", 0.1 * shadow),
      shadowLayer("0 32px 48px -20px", 0.08 * shadow),
    ].join(", "),
    "--links-text": usesDefaultLinkTextColour(style)
      ? (display.colour ?? `var(--dashboard-custom-colour, ${defaultText})`)
      : style.textColour,
    "--links-hover-text":
      style.textHoverColour ??
      display.hoverColour ??
      "var(--dashboard-hover-colour, var(--links-text))",
    "--links-font-size": `${style.fontSize}px`,
    "--links-font-weight": String(style.fontWeight),
    "--links-icon-size": `${style.iconSize}px`,
    "--links-accent": style.accent,
    "--links-hover-bg": `linear-gradient(145deg, ${hexToRgba(style.accent, 0.22)}, ${hexToRgba(style.accent, 0.1)})`,
    "--links-hover-shadow": `0 2px 6px ${hexToRgba(style.accent, 0.12)}, 0 10px 24px -6px ${hexToRgba(style.accent, 0.28)}`,
  } as CSSProperties;
}

export function styleClasses(style: LinkStyle): string {
  return [
    "links",
    `links--${style.mode}`,
    style.hoverLift && "links--lift",
    style.mode === "tiles" && style.hoverGlow && "links--glow",
    style.mode === "tiles" && style.hoverShine && "links--shine",
    !style.showNames && "links--icons-only",
  ]
    .filter(Boolean)
    .join(" ");
}

function round(n: number) {
  return Math.round(n * 1000) / 1000;
}
