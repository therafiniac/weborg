export const CLOCK_SIZE_MIN = 50;
export const CLOCK_SIZE_MAX = 180;

export const clockPartLabels = {
  hour: "Hour",
  minute: "Minute",
  second: "Second",
  dayPeriod: "AM/PM",
  weekday: "Weekday",
  month: "Month",
  day: "Day of month",
} as const;

export type ClockPart = keyof typeof clockPartLabels;
export type ClockPartSizes = Partial<Record<ClockPart, number>>;

export function clockPartSize(sizes: ClockPartSizes | undefined, part: string) {
  const value = Object.hasOwn(clockPartLabels, part)
    ? sizes?.[part as ClockPart]
    : undefined;
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(CLOCK_SIZE_MAX, Math.max(CLOCK_SIZE_MIN, value))
    : 100;
}
