import { defineWidget } from "@/core/widgets/types";

import type { HabiticaKind } from "./api";
import Habitica from "./Habitica";
import HabiticaSettings from "./HabiticaSettings";

export interface HabiticaData {
  view: HabiticaKind;
  maxTasks: number;
}

export const habiticaViews = [
  { value: "daily", label: "Dailies" },
  { value: "todo", label: "To-Dos" },
  { value: "habit", label: "Habits" },
] as const;

export const habiticaWidget = defineWidget<HabiticaData>({
  type: "habitica",
  name: "Habitica",
  description: "Check off Dailies and To-Dos or score Habits.",
  dataVersion: 1,
  defaultData: { view: "daily", maxTasks: 8 },
  Component: Habitica,
  Settings: HabiticaSettings,
});
