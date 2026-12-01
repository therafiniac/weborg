import type { ReactNode } from "react";

import type { CalendarEvent } from "./ical";
import CalendarTimeline from "./CalendarTimeline";
import {
  dayKey,
  eventsOn,
  eventTime,
  shortDay,
  type CalendarView,
} from "./dates";

const weekdays = new Intl.DateTimeFormat(undefined, { weekday: "short" });

export default function CalendarViews({
  view,
  expanded,
  days,
  date,
  today,
  events,
  colors,
  selectDay,
  selectEvent,
}: {
  view: CalendarView;
  expanded: boolean;
  days: Date[];
  date: Date;
  today: Date;
  events: CalendarEvent[];
  colors: Map<string, string>;
  selectDay: (day: Date) => void;
  selectEvent: (event: CalendarEvent) => void;
}) {
  const selected = dayKey(date);
  const currentDay = dayKey(today);
  const eventsFor = (day: Date, empty: ReactNode = "No events.") => {
    const entries = eventsOn(events, day);
    if (entries.length === 0) return <p className="calendar__empty">{empty}</p>;
    return (
      <ul className="calendar__events">
        {entries.map((event) => (
          <li key={JSON.stringify([event.calendarId, event.id])}>
            <button
              type="button"
              className="calendar__event"
              onClick={() => selectEvent(event)}
            >
              <span
                className="calendar__dot"
                style={{ backgroundColor: colors.get(event.calendarId) }}
                aria-hidden
              />
              <span className="calendar__event-time">
                {event.allDay
                  ? "All day"
                  : eventTime.format(new Date(event.start))}
              </span>
              <span className="calendar__event-title">{event.title}</span>
            </button>
          </li>
        ))}
      </ul>
    );
  };

  if (view === "month")
    return (
      <>
        <div
          className="calendar__month"
          role="group"
          aria-label="Month calendar"
        >
          {days.slice(0, 7).map((day) => (
            <span className="calendar__weekday" key={dayKey(day)}>
              {weekdays.format(day)}
            </span>
          ))}
          {days.map((day) => {
            const key = dayKey(day);
            const entries = eventsOn(events, day);
            const dots = [
              ...new Set(entries.map(({ calendarId }) => calendarId)),
            ].slice(0, 3);
            return (
              <button
                key={key}
                type="button"
                className="calendar__date"
                data-outside={day.getMonth() !== date.getMonth()}
                aria-pressed={key === selected}
                aria-current={key === currentDay ? "date" : undefined}
                aria-label={`${shortDay.format(day)}, ${entries.length} ${entries.length === 1 ? "event" : "events"}`}
                onClick={() => selectDay(day)}
              >
                <span>{day.getDate()}</span>
                <span className="calendar__dots" aria-hidden>
                  {dots.map((id) => (
                    <span
                      key={id}
                      className="calendar__dot"
                      style={{ backgroundColor: colors.get(id) }}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        <h3 className="calendar__day-heading">{shortDay.format(date)}</h3>
        {eventsFor(date)}
      </>
    );

  if (expanded && (view === "day" || view === "week"))
    return (
      <CalendarTimeline
        days={days}
        events={events}
        colors={colors}
        selectEvent={selectEvent}
      />
    );

  if (view === "week")
    return (
      <>
        <div className="calendar__week" role="group" aria-label="Week calendar">
          {days.map((day) => {
            const key = dayKey(day);
            return (
              <button
                key={key}
                type="button"
                aria-pressed={selected === key}
                aria-current={key === currentDay ? "date" : undefined}
                className="calendar__date"
                onClick={() => selectDay(day)}
                aria-label={shortDay.format(day)}
              >
                <span>{weekdays.format(day)}</span>
                <span>{day.getDate()}</span>
                <span className="calendar__dots" aria-hidden>
                  {eventsOn(events, day).length || ""}
                </span>
              </button>
            );
          })}
        </div>
        <div className="calendar__week-detail">
          <h3 className="calendar__day-heading">{shortDay.format(date)}</h3>
          {eventsFor(date)}
        </div>
      </>
    );

  const visibleDays =
    view === "day"
      ? days
      : days.filter((day, i) => i === 0 || eventsOn(events, day).length > 0);
  return (
    <div className="calendar__agenda">
      {visibleDays.map((day) => (
        <section key={dayKey(day)}>
          <h3 className="calendar__day-heading">
            {dayKey(day) === currentDay ? "Today · " : ""}
            {shortDay.format(day)}
          </h3>
          {eventsFor(day)}
        </section>
      ))}
    </div>
  );
}
