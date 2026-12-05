import { isRecord } from "@/core/storage/guards";
import { defineWidget } from "@/core/widgets/types";

import type { HabiticaKind } from "./api";
import Habitica from "./Habitica";
import HabiticaSettings from "./HabiticaSettings";

export interface HabiticaData {
  view: HabiticaKind;
  lastView: HabiticaKind | null;
  maxTasks: number;
  hiddenViews: HabiticaKind[];
  hidden: boolean;
  hideOnOpen: boolean;
}

export const habiticaViews = [
  { value: "daily", label: "Dailies" },
  { value: "todo", label: "To-Dos" },
  { value: "habit", label: "Habits" },
] as const;

export function visibleHabiticaViews(hidden: HabiticaKind[]) {
  const visible = habiticaViews.filter(
    (option) => !Array.isArray(hidden) || !hidden.includes(option.value),
  );
  return visible.length > 0 ? visible : [habiticaViews[0]];
}

export const habiticaWidget = defineWidget<HabiticaData>({
  type: "habitica",
  surface: "card",
  name: "Habitica",
  description: "Check off Dailies and To-Dos or score Habits.",
  dataVersion: 4,
  migrations: {
    2: (old) => ({ lastView: null, ...(isRecord(old) ? old : {}) }),
    4: (old) => {
      if (!isRecord(old)) return old;
      const next = { ...old };
      delete next.showAllDailies;
      return next;
    },
  },
  defaultData: {
    view: "daily",
    lastView: null,
    maxTasks: 8,
    hiddenViews: [],
    hidden: false,
    hideOnOpen: false,
  },
  Component: Habitica,
  Settings: HabiticaSettings,
});
