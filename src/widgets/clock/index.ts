import type { HourCycle } from "@/core/time/format";
import { defineWidget } from "@/core/widgets/types";

import Clock from "./Clock";
import ClockSettings from "./ClockSettings";
import type { ClockPartSizes } from "./sizes";

export interface ClockData {
  hourCycle: HourCycle;
  showSeconds: boolean;
  showDate: boolean;
  /** IANA zone, "" = this device's zone. */
  timeZone: string;
  partSizes: ClockPartSizes;
}

export const clockWidget = defineWidget<ClockData>({
  type: "clock",
  name: "Clock",
  description: "The current time and date.",
  defaultData: {
    hourCycle: "auto",
    showSeconds: false,
    showDate: true,
    timeZone: "",
    partSizes: {},
  },
  dataVersion: 1,
  Component: Clock,
  Settings: ClockSettings,
});
