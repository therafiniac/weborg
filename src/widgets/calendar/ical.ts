import ICAL from "ical.js";

import { addDays, dayKey, localDay } from "./dates";

type IcalEvent = InstanceType<typeof ICAL.Event>;
type IcalTime = InstanceType<typeof ICAL.Time>;
type IcalComponent = InstanceType<typeof ICAL.Component>;

export interface CalendarEvent {
  id: string;
  calendarId: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  zone?: string;
  location?: string;
  description?: string;
  url?: string;
  meet?: string;
  guests: string[];
}

function text(component: IcalComponent, key: string) {
  const value: unknown = component.getFirstPropertyValue(key);
  return typeof value === "string" ? value : undefined;
}

export function parseCalendarFeed(body: string) {
  const calendar = new ICAL.Component(ICAL.parse(body.replace(/^\ufeff/, "")));
  if (calendar.name !== "vcalendar")
    throw new Error("Google did not return an iCal calendar.");
  return {
    name: text(calendar, "x-wr-calname")?.trim(),
    components: calendar.getAllSubcomponents("vevent"),
  };
}

function safeLink(value: string | undefined, hosts: string[]) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      hosts.includes(url.hostname)
    )
      return url.href;
  } catch {
    return undefined;
  }
}

function inRange(now: IcalTime, end: IcalTime, from: Date, to: Date) {
  if (now.isDate)
    return now.toString() < dayKey(to) && end.toString() > dayKey(from);
  const start = now.toJSDate().getTime();
  const finish = end.toJSDate().getTime();
  return start < to.getTime() && Math.max(finish, start + 1) > from.getTime();
}

const cancelled = (component: IcalComponent) =>
  text(component, "status")?.toUpperCase() === "CANCELLED";

function fromOccurrence(
  event: IcalEvent,
  start: IcalTime,
  end: IcalTime,
  calendarId: string,
  id: string,
): CalendarEvent {
  const description = text(event.component, "description");
  const meeting =
    text(event.component, "x-google-conference") ??
    description?.match(/https:\/\/meet\.google\.com\/[a-z0-9-]+/i)?.[0];
  const startTime = start.toJSDate().getTime();
  const endTime = end.toJSDate().getTime();
  const zone: unknown = event.component
    .getFirstProperty("dtstart")
    ?.getParameter("tzid");
  return {
    id,
    calendarId,
    title: text(event.component, "summary") || "Busy",
    start: start.isDate ? start.toString() : new Date(startTime).toISOString(),
    end: start.isDate
      ? end.compare(start) > 0
        ? end.toString()
        : dayKey(addDays(localDay(start.toString()), 1))
      : new Date(Math.max(endTime, startTime + 1)).toISOString(),
    allDay: start.isDate,
    zone: typeof zone === "string" ? zone : undefined,
    location: text(event.component, "location"),
    description,
    url: safeLink(text(event.component, "url"), [
      "calendar.google.com",
      "www.google.com",
    ]),
    meet: safeLink(meeting, ["meet.google.com"]),
    guests: event.component.getAllProperties("attendee").flatMap((property) => {
      const value: unknown = property.getFirstValue();
      return typeof value === "string" && /^mailto:.+$/i.test(value)
        ? [value.slice(7)]
        : [];
    }),
  };
}

export function calendarOccurrences(
  source: ReturnType<typeof parseCalendarFeed>,
  calendarId: string,
  from: Date,
  to: Date,
) {
  const exceptions = new Map<string, IcalComponent[]>();
  const instances = new Map<string, CalendarEvent>();
  let remaining = 100_000;
  let truncated = false;

  for (const component of source.components) {
    const uid = text(component, "uid");
    if (!uid || !component.hasProperty("recurrence-id")) continue;
    const entries = exceptions.get(uid) ?? [];
    entries.push(component);
    exceptions.set(uid, entries);
  }

  const add = (
    event: IcalEvent,
    start: IcalTime,
    end: IcalTime,
    id: string,
  ) => {
    if (
      cancelled(event.component) ||
      !start ||
      !end ||
      !inRange(start, end, from, to)
    )
      return;
    instances.set(id, fromOccurrence(event, start, end, calendarId, id));
  };

  for (const component of source.components) {
    const uid = text(component, "uid");
    if (
      !uid ||
      component.hasProperty("recurrence-id") ||
      !component.hasProperty("dtstart") ||
      cancelled(component)
    )
      continue;

    try {
      const changes = exceptions.get(uid) ?? [];
      const removed = new Set(
        changes
          .filter(cancelled)
          .map((change) => new ICAL.Event(change).recurrenceId.toUnixTime()),
      );
      const event = new ICAL.Event(component, {
        exceptions: changes.filter(
          (change) => !cancelled(change) && change.hasProperty("dtstart"),
        ),
      });
      if (!event.isRecurring()) {
        add(event, event.startDate, event.endDate, uid);
        continue;
      }
      const iterator = event.iterator();
      let finished = false;
      for (let i = 0; i < 20_000 && remaining > 0; i++, remaining--) {
        const next = iterator.next();
        if (
          !next ||
          (next.isDate ? next.toString() >= dayKey(to) : next.toJSDate() >= to)
        ) {
          finished = true;
          break;
        }
        const original = next.toUnixTime();
        if (removed.has(original)) continue;
        const slot = event.getOccurrenceDetails(next);
        add(slot.item, slot.startDate, slot.endDate, `${uid}/${original}`);
      }
      if (!finished) truncated = true;
    } catch {
      // An invalid event should not prevent other events from being shown.
      truncated = true;
    }
  }

  // A moved occurrence can have an original start outside the current view.
  for (const [uid, components] of exceptions) {
    for (const component of components) {
      if (!component.hasProperty("dtstart")) continue;
      try {
        const event = new ICAL.Event(component);
        add(
          event,
          event.startDate,
          event.endDate,
          `${uid}/${event.recurrenceId.toUnixTime()}`,
        );
      } catch {
        truncated = true;
      }
    }
  }

  return { events: [...instances.values()], truncated };
}
