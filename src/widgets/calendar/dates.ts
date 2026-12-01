export const calendarViews = [
  { value: "month", label: "Month" },
  { value: "week", label: "Week" },
  { value: "day", label: "Day" },
  { value: "agenda", label: "Agenda" },
] as const;

export type CalendarView = (typeof calendarViews)[number]["value"];

export function dayKey(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");
}

export function localDay(key: string) {
  return new Date(key + "T00:00:00");
}

export function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function dateRange(date: Date, view: CalendarView) {
  const day = localDay(dayKey(date));
  const first =
    view === "month" ? new Date(day.getFullYear(), day.getMonth(), 1) : day;
  const start =
    view === "month" || view === "week"
      ? addDays(first, -first.getDay())
      : first;
  const length = view === "month" ? 42 : view === "day" ? 1 : 7;
  return {
    start,
    end: addDays(start, length),
    days: Array.from({ length }, (_, index) => addDays(start, index)),
  };
}

export function movePeriod(date: Date, view: CalendarView, step: number) {
  if (view === "month")
    return new Date(date.getFullYear(), date.getMonth() + step, 1);
  return addDays(date, step * (view === "day" ? 1 : 7));
}

export function eventsOn<
  T extends { start: string; end: string; allDay: boolean },
>(events: readonly T[], day: Date) {
  const first = dayKey(day);
  const next = dayKey(addDays(day, 1));
  return events
    .filter((event) =>
      event.allDay
        ? event.start < next && event.end > first
        : new Date(event.start) < localDay(next) &&
          new Date(event.end) > localDay(first),
    )
    .sort(
      (a, b) =>
        Number(b.allDay) - Number(a.allDay) ||
        (a.allDay
          ? a.start.localeCompare(b.start)
          : Date.parse(a.start) - Date.parse(b.start)),
    );
}

export const shortDay = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
});
export const monthLabel = new Intl.DateTimeFormat(undefined, {
  month: "long",
  year: "numeric",
});
export const eventTime = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});
