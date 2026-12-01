export const GOOGLE_CALENDAR_ORIGIN = "https://calendar.google.com/*";
export const GOOGLE_CALENDAR_URL = "https://calendar.google.com/";
export const GOOGLE_CALENDAR_HELP =
  "https://support.google.com/calendar/answer/37648";

export const calendarSize = {
  width: { min: 240, max: 960, initial: 380 },
  height: { min: 260, max: 850, initial: 540 },
};

export const calendarDisplayDefaults = {
  view: "agenda" as const,
  width: calendarSize.width.initial,
  height: calendarSize.height.initial,
};
