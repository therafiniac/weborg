import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeBrowser } from "wxt/testing/fake-browser";

import { hiddenContentPasswordItem } from "@/core/security/hiddenContentPassword";
import { createBackup } from "@/core/storage/backup";
import { defaultSettings, settingsItem } from "@/core/storage/settings";
import App from "@/entrypoints/newtab/App";

import { addDays, dayKey } from "./dates";
import { privateCalendarLink } from "./feed";
import { calendarOccurrences, parseCalendarFeed } from "./ical";
import { calendarFeedCacheItem, calendarFeedsItem } from "./storage";

const privateLink =
  "https://calendar.google.com/calendar/ical/work%40example.com/private-testsecret/basic.ics";

function ical(...content: string[]) {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Weborg tests//EN",
    ...content,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

beforeEach(() => fakeBrowser.reset());
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("adds Calendar through Widgets and applies both size sliders on the dashboard", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(
    await screen.findByRole("button", { name: "Open settings" }),
  );
  await user.click(screen.getByRole("tab", { name: "Widgets" }));
  await user.selectOptions(
    screen.getByLabelText("Widget to add"),
    "google-calendar",
  );
  await user.click(screen.getByRole("button", { name: "Add widget" }));
  const settings = within(screen.getByRole("dialog", { name: "Settings" }));
  await user.click(settings.getByRole("button", { name: "Google Calendar" }));
  const view = await settings.findByLabelText("Calendar view");
  const reset = settings.getByRole("button", { name: "Reset to default" });
  expect(reset).toBeDisabled();
  await user.selectOptions(view, "month");
  fireEvent.change(
    await settings.findByRole("slider", { name: /Widget width/ }),
    { target: { value: "900" } },
  );
  fireEvent.change(settings.getByRole("slider", { name: /Widget height/ }), {
    target: { value: "690" },
  });
  const widget = await screen.findByRole("region", { name: "Google Calendar" });
  expect(widget.style.width).toContain("900px");
  expect(widget.style.getPropertyValue("--calendar-height")).toContain("690px");
  await user.click(reset);
  expect(view).toHaveValue("agenda");
  expect(widget.style.width).toContain("380px");
  expect(widget.style.getPropertyValue("--calendar-height")).toContain("540px");
  expect(reset).toBeDisabled();
});

it("loads a private link directly from Google and keeps events and URLs out of backups", async () => {
  const user = userEvent.setup();
  const today = new Date();
  const date = (value: Date) => dayKey(value).replaceAll("-", "");
  const body = ical(
    "X-WR-CALNAME:Work",
    "BEGIN:VEVENT",
    "UID:review",
    "SUMMARY:Design review",
    "DTSTART;VALUE=DATE:" + date(today),
    "DTEND;VALUE=DATE:" + date(addDays(today, 1)),
    "URL:https://calendar.google.com/calendar/event?eid=test",
    "DESCRIPTION:Join https://meet.google.com/abc-defg-hij",
    "END:VEVENT",
  );
  const permission = vi
    .spyOn(fakeBrowser.permissions, "request")
    .mockImplementation(async () => true);
  vi.spyOn(fakeBrowser.permissions, "contains").mockImplementation(
    async () => true,
  );
  const fetchMock = vi.fn(
    async () => new Response(body, { headers: { ETag: '"demo"' } }),
  );
  vi.stubGlobal("fetch", fetchMock);
  await settingsItem.setValue({
    ...defaultSettings,
    widgets: [
      {
        id: "calendar",
        type: "google-calendar",
        position: "middle-centre",
        order: 0,
        display: {},
      },
    ],
  });
  await hiddenContentPasswordItem.setValue({ password: null });
  const { unmount } = render(<App />);
  const widget = within(
    await screen.findByRole("region", { name: "Google Calendar" }),
  );
  await user.type(widget.getByLabelText("Private calendar link"), privateLink);
  await user.click(widget.getByRole("button", { name: "Add calendar" }));
  await user.click(
    await widget.findByRole("button", { name: /Design review/ }),
  );
  expect(
    widget.getByRole("link", { name: "Join Google Meet" }),
  ).toHaveAttribute("href", "https://meet.google.com/abc-defg-hij");
  expect(
    widget.getByRole("link", { name: "Open in Google Calendar" }),
  ).toHaveAttribute(
    "href",
    "https://calendar.google.com/calendar/event?eid=test",
  );
  expect(permission).toHaveBeenCalledWith(
    expect.objectContaining({ origins: ["https://calendar.google.com/*"] }),
  );
  expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
    privateLink,
    expect.objectContaining({
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
    }),
  );
  expect(await calendarFeedsItem.getValue()).toMatchObject([
    { name: "Work", url: privateLink },
  ]);
  expect(Object.keys(await calendarFeedCacheItem.getValue())).toHaveLength(1);
  const backup = JSON.stringify(await createBackup());
  expect(backup).not.toContain(privateLink);
  expect(backup).not.toContain("Design review");
  expect(document.body.innerText ?? document.body.textContent).not.toContain(
    privateLink,
  );
  await user.click(widget.getByRole("button", { name: "Back to calendar" }));
  await user.click(widget.getByRole("radio", { name: "Month" }));
  expect(widget.getByRole("group", { name: "Month calendar" })).toBeVisible();
  await user.click(widget.getByRole("button", { name: "Hide events" }));
  expect(widget.queryByText("Design review")).toBeNull();
  expect(widget.queryByRole("group", { name: "Month calendar" })).toBeNull();
  await user.click(widget.getByRole("button", { name: "Show events" }));
  expect(await widget.findByRole("radio", { name: "Month" })).toBeChecked();
  unmount();
  render(<App />);
  expect(await screen.findByRole("radio", { name: "Month" })).toBeChecked();
  expect(fetchMock).toHaveBeenCalledTimes(1);

  const secondLink = privateLink.replace("work%40", "family%40");
  fetchMock.mockImplementation(
    async () =>
      new Response(
        body
          .replace("X-WR-CALNAME:Work", "X-WR-CALNAME:Family")
          .replace("Design review", "Family lunch"),
        { headers: { ETag: '"family"' } },
      ),
  );
  await user.click(screen.getByRole("button", { name: "Open settings" }));
  await user.click(screen.getByRole("tab", { name: "Widgets" }));
  const settings = within(screen.getByRole("dialog", { name: "Settings" }));
  await user.click(settings.getByRole("button", { name: "Google Calendar" }));
  await user.click(
    await settings.findByRole("button", { name: "Add another calendar" }),
  );
  await user.type(settings.getByLabelText("Private calendar link"), secondLink);
  await user.click(settings.getByRole("button", { name: "Add calendar" }));
  const family = await settings.findByRole("checkbox", { name: "Family" });
  expect(family).toBeChecked();
  const familyColor = settings.getByLabelText("Color for Family");
  expect(familyColor).not.toHaveValue(
    settings.getByLabelText<HTMLInputElement>("Color for Work").value,
  );
  fireEvent.change(familyColor, { target: { value: "#dd6600" } });
  await user.click(settings.getByRole("checkbox", { name: "Work" }));
  await user.click(settings.getByRole("button", { name: "Reset to default" }));
  expect(family).toBeChecked();
  expect(settings.getByRole("checkbox", { name: "Work" })).not.toBeChecked();
  expect(familyColor).toHaveValue("#dd6600");
  expect(await calendarFeedsItem.getValue()).toMatchObject([
    { name: "Work", url: privateLink },
    { name: "Family", url: secondLink, color: "#dd6600" },
  ]);
  await user.click(settings.getByRole("button", { name: "Close settings" }));
  const updatedCalendar = within(
    screen.getByRole("region", { name: "Google Calendar" }),
  );
  expect(await updatedCalendar.findByText("Family lunch")).toBeInTheDocument();
  expect(updatedCalendar.queryByText("Design review")).toBeNull();
});

it("accepts Google secret feed links and rejects unrelated and non-HTTPS addresses", () => {
  expect(privateCalendarLink(" " + privateLink)).toBe(privateLink);
  for (const invalid of [
    privateLink.replace("https:", "http:"),
    privateLink.replace("calendar.google.com", "calendar.google.com.evil.test"),
    privateLink.replace("private-testsecret", "public"),
    privateLink + "?other=1",
  ])
    expect(() => privateCalendarLink(invalid)).toThrow(
      "Secret address in iCal format",
    );
});

it("keeps all-day dates, expands recurrences, and handles cancelled and moved occurrences", () => {
  const calendar = parseCalendarFeed(
    ical(
      "BEGIN:VEVENT",
      "UID:all-day",
      "SUMMARY:Holiday",
      "DTSTART;VALUE=DATE:20261201",
      "DTEND;VALUE=DATE:20261203",
      "END:VEVENT",
      "BEGIN:VEVENT",
      "UID:weekly",
      "SUMMARY:Meeting",
      "DTSTART:20261201T100000Z",
      "DTEND:20261201T110000Z",
      "RRULE:FREQ=DAILY;COUNT=4",
      "EXDATE:20261202T100000Z",
      "END:VEVENT",
      "BEGIN:VEVENT",
      "UID:weekly",
      "RECURRENCE-ID:20261203T100000Z",
      "STATUS:CANCELLED",
      "END:VEVENT",
      "BEGIN:VEVENT",
      "UID:weekly",
      "RECURRENCE-ID:20261204T100000Z",
      "DTSTART:20261203T150000Z",
      "DTEND:20261203T160000Z",
      "SUMMARY:Moved meeting",
      "END:VEVENT",
    ),
  );
  const { events, truncated } = calendarOccurrences(
    calendar,
    "work",
    new Date(2026, 11, 1),
    new Date(2026, 11, 6),
  );
  expect(truncated).toBe(false);
  expect(events).toHaveLength(3);
  expect(events.find(({ title }) => title === "Holiday")).toMatchObject({
    start: "2026-12-01",
    end: "2026-12-03",
    allDay: true,
  });
  expect(events.find(({ title }) => title === "Meeting")?.start).toBe(
    "2026-12-01T10:00:00.000Z",
  );
  expect(events.find(({ title }) => title === "Moved meeting")?.start).toBe(
    "2026-12-03T15:00:00.000Z",
  );
});
