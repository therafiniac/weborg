import { lazy, Suspense } from "react";

import { defineWidget, type WidgetProps } from "@/core/widgets/types";

import { calendarDisplayDefaults } from "./config";
import type { CalendarView } from "./dates";

export interface CalendarData {
  view: CalendarView;
  width: number;
  height: number;
  calendars: string[] | null;
  hideOnOpen: boolean;
  hidden: boolean;
}

const Calendar = lazy(() => import("./Calendar"));
const CalendarSettings = lazy(() => import("./CalendarSettings"));

function CalendarComponent(props: WidgetProps<CalendarData>) {
  return (
    <Suspense fallback={null}>
      <Calendar {...props} />
    </Suspense>
  );
}

function CalendarSettingsComponent(props: WidgetProps<CalendarData>) {
  return (
    <Suspense fallback={null}>
      <CalendarSettings {...props} />
    </Suspense>
  );
}

export const calendarWidget = defineWidget<CalendarData>({
  type: "google-calendar",
  surface: "card",
  name: "Google Calendar",
  description: "See your events in Month, Week, Day, or Agenda view.",
  dataVersion: 1,
  defaultData: {
    ...calendarDisplayDefaults,
    calendars: null,
    hideOnOpen: false,
    hidden: false,
  },
  Component: CalendarComponent,
  Settings: CalendarSettingsComponent,
});
