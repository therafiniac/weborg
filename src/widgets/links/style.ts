import type { CSSProperties } from "react";

import {
  normalizeColour,
  type WidgetDisplay,
  type WidgetSurface,
} from "@/core/appearance/appearance";

export interface LinkStyle {
  /** "tiles" is the stored value for Glass in existing installs. */
  mode: "tiles" | "solid" | "outline" | "plain";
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
  borderWidth?: number;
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
  tabGap?: number;
  tabTint?: number;
  panelPadding?: number;
  panelTint?: number;
  /** Glass tab and panel opacity. When unset, it follows the tile opacity. */
  panelOpacity?: number;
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

export const usesDefaultLinkTextColour = (style: LinkStyle) =>
  style.textColourAuto ??
  (style.textColour.toLowerCase() === glassPreset.textColour ||
    style.textColour.toLowerCase() === plainPreset.textColour);

export function linkStyleMode(
  savedMode: LinkStyle["mode"],
  surface?: WidgetSurface,
): LinkStyle["mode"] {
  return surface === "glass" ? "tiles" : (surface ?? savedMode);
}

/** Fill in fields missing from older saved data and apply the shared surface. */
export function resolveStyle(
  style?: Partial<LinkStyle>,
  surface?: WidgetSurface,
): LinkStyle {
  const { mode, textHoverColour, ...saved } = style ?? {};
  const hover = normalizeColour(textHoverColour);
  return {
    ...glassPreset,
    ...saved,
    mode: linkStyleMode(mode ?? glassPreset.mode, surface),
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
  const glass = style.mode === "tiles";
  const solid = style.mode === "solid";
  const shadow = style.shadow / 50;
  const fill = (alpha: number) =>
    tint(style.background, alpha, glassPreset.background, "--tile-rgb");
  const tileBackground = glass
    ? `linear-gradient(145deg, ${fill(bg)}, ${fill(bg * 0.75)})`
    : solid
      ? fill(1)
      : "transparent";
  const panelBackground = glass
    ? fill((style.panelOpacity ?? style.backgroundOpacity * 0.55) / 100)
    : tileBackground;
  const defaultText =
    glass || solid ? "var(--tile-text)" : "var(--backdrop-text)";
  return {
    "--links-columns": String(Math.max(1, Math.round(columns))),
    "--links-tile-width": `${style.tileWidth}px`,
    "--links-tile-height": `${style.tileHeight}px`,
    "--links-gap": `${style.gap}px`,
    "--links-panel-bg": panelBackground,
    "--links-bg": tileBackground,
    "--links-solid-tab-opacity": solid ? 1 : undefined,
    "--links-blur": glass ? `blur(${style.blur}px)` : "none",
    "--links-tile-highlight": glass ? "var(--glass-highlight)" : "transparent",
    "--links-popover-bg": solid ? fill(1) : "var(--popover-bg-solid)",
    "--links-popover-surface":
      glass || style.mode === "plain"
        ? "var(--popover-bg)"
        : "var(--links-popover-bg)",
    "--links-popover-blur":
      glass || style.mode === "plain" ? "blur(20px)" : "none",
    "--links-radius": `${style.radius}px`,
    "--links-border-width": `${style.mode === "plain" ? 1 : (style.borderWidth ?? 1)}px`,
    "--links-tab-gap": `${style.tabGap ?? 0}px`,
    "--links-tab-tint": `${style.tabTint ?? 18}%`,
    "--links-panel-padding": `${style.panelPadding ?? (style.mode === "plain" ? 22 : 28)}px`,
    "--links-panel-tint-strength": `${style.panelTint ?? 14}%`,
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
    // Negative spread keeps the panel shadow below the seam with the tabs.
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
    "--links-hover-bg": `linear-gradient(145deg, ${hexToRgba(style.accent, 0.22)}, ${hexToRgba(style.accent, 0.1)})${solid ? `, ${tileBackground}` : ""}`,
    "--links-hover-shadow": `0 2px 6px ${hexToRgba(style.accent, 0.12)}, 0 10px 24px -6px ${hexToRgba(style.accent, 0.28)}`,
  } as CSSProperties;
}

export function styleClasses(style: LinkStyle): string {
  const boxed = style.mode !== "plain";
  return [
    "links",
    boxed ? "links--tiles" : "links--plain",
    style.hoverLift && "links--lift",
    boxed && style.hoverGlow && "links--glow",
    style.mode === "tiles" && style.hoverShine && "links--shine",
    !style.showNames && "links--icons-only",
  ]
    .filter(Boolean)
    .join(" ");
}

function round(n: number) {
  return Math.round(n * 1000) / 1000;
}
