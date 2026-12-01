import type { CalendarEvent } from "./ical";
import { addDays, dayKey, eventsOn, eventTime, shortDay } from "./dates";

function minuteInDay(value: string, day: Date) {
  const date = new Date(value);
  if (date < day) return 0;
  if (date >= addDays(day, 1)) return 1440;
  return date.getHours() * 60 + date.getMinutes();
}

export default function CalendarTimeline({
  days,
  events,
  colors,
  selectEvent,
}: {
  days: Date[];
  events: CalendarEvent[];
  colors: Map<string, string>;
  selectEvent: (event: CalendarEvent) => void;
}) {
  const columns = days.map((day) => {
    const entries = eventsOn(events, day);
    const laneEnds: number[] = [];
    const timed = entries
      .filter(({ allDay }) => !allDay)
      .map((event) => {
        const start = minuteInDay(event.start, day);
        const end = Math.min(
          1440,
          Math.max(start + 20, minuteInDay(event.end, day)),
        );
        const freeLane = laneEnds.findIndex((laneEnd) => laneEnd <= start);
        const lane = freeLane < 0 ? laneEnds.length : freeLane;
        laneEnds[lane] = end;
        return { event, start, end, lane };
      });
    return {
      day,
      allDay: entries.filter(({ allDay }) => allDay),
      timed,
      lanes: Math.max(1, laneEnds.length),
    };
  });
  const timed = columns.flatMap((column) => column.timed);
  const first = timed.reduce(
    (hour, entry) => Math.min(hour, Math.floor(entry.start / 60)),
    8,
  );
  const last = timed.reduce(
    (hour, entry) => Math.max(hour, Math.ceil(entry.end / 60)),
    18,
  );
  const hours = Array.from({ length: last - first }, (_, i) => first + i);
  const minutes = (last - first) * 60;
  return (
    <div
      className="calendar-timeline"
      aria-label={days.length > 1 ? "Week timeline" : "Day timeline"}
    >
      <div
        className="calendar-timeline__grid"
        style={{
          gridTemplateColumns: `3.75rem repeat(${days.length}, minmax(8rem, 1fr))`,
        }}
      >
        <span />
        {columns.map(({ day, allDay }) => (
          <div key={dayKey(day)} className="calendar-timeline__day">
            <h3 className="calendar__day-heading">{shortDay.format(day)}</h3>
            {allDay.map((event) => (
              <button
                key={JSON.stringify([event.calendarId, event.id])}
                type="button"
                className="calendar-timeline__all-day"
                onClick={() => selectEvent(event)}
              >
                <span
                  className="calendar__dot"
                  style={{ backgroundColor: colors.get(event.calendarId) }}
                  aria-hidden
                />
                {event.title}
              </button>
            ))}
          </div>
        ))}
        <div className="calendar-timeline__hours" aria-hidden>
          {hours.map((hour) => (
            <span key={hour}>
              {eventTime.format(new Date(2000, 0, 1, hour))}
            </span>
          ))}
        </div>
        {columns.map(({ day, timed, lanes }) => (
          <div key={dayKey(day)} className="calendar-timeline__column">
            {timed.map(({ event, start, end, lane }) => (
              <button
                key={JSON.stringify([event.calendarId, event.id])}
                type="button"
                className="calendar-timeline__event"
                title={event.title}
                onClick={() => selectEvent(event)}
                style={{
                  top: `${((start - first * 60) / minutes) * 100}%`,
                  height: `${((end - start) / minutes) * 100}%`,
                  left: `${(lane / lanes) * 100}%`,
                  width: `${100 / lanes}%`,
                  borderInlineStartColor: colors.get(event.calendarId),
                }}
              >
                <strong>{event.title}</strong>
                <span>{eventTime.format(new Date(event.start))}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
