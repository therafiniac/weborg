import { defineWidget } from "@/core/widgets/types";
import type { ShowPassword } from "@/ui/TaskPasswordSettings";

import type { HabiticaKind } from "./api";
import Habitica from "./Habitica";
import HabiticaSettings from "./HabiticaSettings";

export interface HabiticaData {
  view: HabiticaKind;
  maxTasks: number;
  hiddenViews: HabiticaKind[];
  hidden: boolean;
  hideOnOpen: boolean;
  showPassword: ShowPassword;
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
  name: "Habitica",
  description: "Check off Dailies and To-Dos or score Habits.",
  dataVersion: 1,
  defaultData: {
    view: "daily",
    maxTasks: 8,
    hiddenViews: [],
    hidden: false,
    hideOnOpen: false,
    showPassword: "none",
  },
  Component: Habitica,
  Settings: HabiticaSettings,
});
