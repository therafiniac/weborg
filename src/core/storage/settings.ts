import { storage } from "wxt/utils/storage";

import {
  defaultAppearance,
  normalizeAppearance,
  normalizeDisplay,
  type Appearance,
  type WidgetDisplay,
} from "@/core/appearance/appearance";
import {
  carouselPositionsFor,
  isPosition,
  POSITIONS,
  type Position,
} from "@/core/layout/positions";

import { isRecord } from "./guards";

export type { WidgetDisplay };
export { isRecord };

export interface WidgetInstance {
  id: string;
  /** Widget type from the registry, e.g. "text". */
  type: string;
  position: Position;
  order: number;
  display: WidgetDisplay;
}

/** Page-level toggles from the corner buttons. */
export interface PageUi {
  /** Locked: no settings, adding, dragging or new folders. */
  locked: boolean;
  /** All widgets hidden; only the background shows. */
  widgetsHidden: boolean;
}

export const defaultPageUi: PageUi = { locked: false, widgetsHidden: false };

export interface Settings {
  appearance: Appearance;
  ui: PageUi;
  widgets: WidgetInstance[];
  carouselPositions: Position[];
  rememberCarouselPositions: Position[];
}

export const SETTINGS_VERSION = 5;

/**
 * Stored-data migrations, keyed by the version they upgrade to. They only
 * fill missing fields and never overwrite existing ones (see linksMigrations
 * for why).
 */
export const settingsMigrations: Record<number, (old: unknown) => unknown> = {
  // v2: global appearance added
  2: (old) => ({
    appearance: defaultAppearance,
    ...(isRecord(old) ? old : {}),
  }),
  // v3: lock and hide-widgets toggles
  3: (old) => ({
    ui: defaultPageUi,
    ...(isRecord(old) ? old : {}),
  }),
  4: (old) => ({
    carouselPositions: [],
    ...(isRecord(old) ? old : {}),
  }),
  5: (old) => ({
    rememberCarouselPositions: [],
    ...(isRecord(old) ? old : {}),
  }),
};

export const defaultSettings: Settings = {
  appearance: defaultAppearance,
  ui: defaultPageUi,
  carouselPositions: [],
  rememberCarouselPositions: [],
  widgets: [
    {
      id: "default-clock",
      type: "clock",
      position: "middle-centre",
      order: 0,
      display: {},
    },
    {
      id: "default-greeting",
      type: "greeting",
      position: "middle-centre",
      order: 1,
      display: {},
    },
    {
      id: "default-search",
      type: "search",
      position: "middle-centre",
      order: 2,
      display: {},
    },
    {
      id: "default-links",
      type: "links",
      position: "middle-centre",
      order: 3,
      display: {},
    },
  ],
};

/** Synced across devices; keep small (see docs/ARCHITECTURE.md section 4). */
export const settingsItem = storage.defineItem<Settings>("sync:settings", {
  fallback: defaultSettings,
  version: SETTINGS_VERSION,
  migrations: settingsMigrations,
});

/**
 * Return a fully valid Settings object from anything stored or imported.
 * Invalid widget entries are dropped rather than crashing the page.
 */
export function normalizeSettings(value: unknown): Settings {
  if (!isRecord(value)) return defaultSettings;
  const widgets = Array.isArray(value.widgets)
    ? value.widgets.flatMap((widget, index): WidgetInstance[] => {
        if (
          !isRecord(widget) ||
          typeof widget.id !== "string" ||
          typeof widget.type !== "string"
        )
          return [];
        return [
          {
            id: widget.id,
            type: widget.type,
            position: isPosition(widget.position)
              ? widget.position
              : "middle-centre",
            order: typeof widget.order === "number" ? widget.order : index,
            display: normalizeDisplay(widget.display),
          },
        ];
      })
    : defaultSettings.widgets;
  const remembered = Array.isArray(value.rememberCarouselPositions)
    ? value.rememberCarouselPositions
    : [];

  return {
    appearance: normalizeAppearance(value.appearance),
    ui: normalizeUi(value.ui),
    widgets,
    carouselPositions: carouselPositionsFor(
      widgets,
      Array.isArray(value.carouselPositions) ? value.carouselPositions : [],
    ),
    rememberCarouselPositions: POSITIONS.filter((position) =>
      remembered.includes(position),
    ),
  };
}

function normalizeUi(value: unknown): PageUi {
  if (!isRecord(value)) return defaultPageUi;
  return {
    locked: value.locked === true,
    widgetsHidden: value.widgetsHidden === true,
  };
}
