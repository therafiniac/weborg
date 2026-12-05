import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Maximize2,
  RefreshCw,
  X,
} from "lucide-react";
import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

import { useHiddenContentPassword } from "@/core/security/hiddenContentPassword";
import { useTabWidgetHidden } from "@/core/security/TabWidgetPrivacy";
import { useStorageItem } from "@/core/storage/useStorageItem";
import { useTime } from "@/core/time/useTime";
import type { WidgetProps } from "@/core/widgets/types";
import HiddenItems from "@/ui/HiddenItems";
import { PasswordPrompt } from "@/ui/PasswordFields";
import SegmentedControl from "@/ui/SegmentedControl";

import type { CalendarData } from ".";
import CalendarFeedForm from "./CalendarFeedForm";
import CalendarViews from "./CalendarViews";
import { calendarSize, GOOGLE_CALENDAR_URL } from "./config";
import {
  calendarViews,
  dateRange,
  eventTime,
  localDay,
  monthLabel,
  movePeriod,
  shortDay,
} from "./dates";
import type { CalendarEvent } from "./ical";
import {
  calendarFeedsItem,
  visibleCalendarFeeds,
  type CalendarFeed,
} from "./storage";
import { useCalendarEvents } from "./useCalendarEvents";
import "./Calendar.css";

function CalendarTitle() {
  return (
    <h2>
      <CalendarDays size={17} aria-hidden /> Google Calendar
    </h2>
  );
}

function dimension(
  value: number,
  { min, max, initial }: typeof calendarSize.width,
) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : initial;
}

export default function Calendar(props: WidgetProps<CalendarData>) {
  const [feeds] = useStorageItem(calendarFeedsItem);
  if (feeds === undefined) return null;
  const width = dimension(props.data.width, calendarSize.width);
  const height = dimension(props.data.height, calendarSize.height);
  const size = {
    width: `min(${width}px, calc(100vw - 3rem))`,
    "--calendar-height": `min(${height}px, calc(100dvh - 3rem))`,
  } as CSSProperties;

  return (
    <section
      className="calendar-widget widget-surface"
      aria-label="Google Calendar"
      style={size}
    >
      {feeds.length > 0 ? (
        <SubscribedCalendar feeds={feeds} {...props} />
      ) : (
        <>
          <CalendarTitle />
          <CalendarFeedForm
            onAdded={(id) => {
              if (Array.isArray(props.data.calendars))
                props.setData({ ...props.data, calendars: [id] });
            }}
          />
        </>
      )}
    </section>
  );
}

function SubscribedCalendar({
  feeds,
  instance,
  data,
  setData,
}: WidgetProps<CalendarData> & { feeds: CalendarFeed[] }) {
  const [date, setDate] = useState(() => new Date());
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<CalendarEvent | null>(null);
  const [tabHidden, setTabHidden] = useTabWidgetHidden(
    instance.id,
    "google-calendar",
  );
  const [asking, setAsking] = useState(false);
  const password = useHiddenContentPassword();
  const now = useTime("minute");
  const view =
    calendarViews.find(({ value }) => value === data.view)?.value ?? "agenda";
  const range = dateRange(date, view);
  const calendars = useMemo(
    () => visibleCalendarFeeds(feeds, data.calendars),
    [feeds, data.calendars],
  );
  const { events, loading, errors, refresh } = useCalendarEvents(
    calendars,
    range.start,
    range.end,
  );
  const hidden = data.hideOnOpen ? tabHidden : data.hidden;
  const setHidden = (value: boolean) => {
    if (data.hideOnOpen) setTabHidden(value);
    else setData({ ...data, hidden: value });
  };
  const reveal = () => {
    setAsking(false);
    setHidden(false);
  };
  const toggle = () => {
    if (hidden) {
      if (password === undefined) return;
      if (password) setAsking((value) => !value);
      else reveal();
      return;
    }
    setSelected(null);
    setQuery("");
    setHidden(true);
  };
  const search = query.trim().toLocaleLowerCase();
  const filtered = (events ?? []).filter(
    ({ title, location }) =>
      title.toLocaleLowerCase().includes(search) ||
      location?.toLocaleLowerCase().includes(search),
  );
  const period =
    view === "month"
      ? monthLabel.format(date)
      : view === "day"
        ? shortDay.format(date)
        : `${shortDay.format(range.days[0]!)} – ${shortDay.format(range.days.at(-1)!)}`;
  const eventCalendar = calendars.find(({ id }) => id === selected?.calendarId);

  const content = (
    <>
      <header className="calendar__header">
        <CalendarTitle />
        <div className="calendar__controls">
          <button
            type="button"
            className="calendar__icon"
            aria-label={hidden ? "Show events" : "Hide events"}
            title={hidden ? "Show events" : "Hide events"}
            onClick={toggle}
          >
            {hidden ? (
              <Eye size={16} aria-hidden />
            ) : (
              <EyeOff size={16} aria-hidden />
            )}
          </button>
          <button
            type="button"
            className="calendar__icon"
            aria-label="Refresh Calendar"
            title="Refresh Calendar"
            aria-busy={loading}
            disabled={loading || calendars.length === 0}
            onClick={refresh}
          >
            <RefreshCw
              size={16}
              aria-hidden
              className={loading ? "refresh-icon--loading" : undefined}
            />
          </button>
          <button
            type="button"
            className="calendar__icon"
            aria-label={
              expanded ? "Close expanded calendar" : "Expand calendar"
            }
            title={expanded ? "Close expanded calendar" : "Expand calendar"}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? (
              <X size={18} aria-hidden />
            ) : (
              <Maximize2 size={16} aria-hidden />
            )}
          </button>
        </div>
      </header>
      {hidden ? (
        asking && password ? (
          <PasswordPrompt
            record={password}
            label="Hidden content password"
            submitLabel="Show events"
            variant="glass"
            onSuccess={reveal}
            onCancel={() => setAsking(false)}
          />
        ) : (
          <HiddenItems
            count={events?.length ?? null}
            className="calendar__empty"
            message={
              events
                ? `${events.length} ${events.length === 1 ? "event" : "events"} hidden.`
                : "Events hidden."
            }
          />
        )
      ) : selected && eventCalendar ? (
        <article className="calendar-details">
          <button
            type="button"
            className="link-button"
            onClick={() => setSelected(null)}
          >
            Back to calendar
          </button>
          <h3>{selected.title}</h3>
          <p>
            {selected.allDay
              ? `${shortDay.format(localDay(selected.start))} · All day`
              : `${shortDay.format(new Date(selected.start))} · ${eventTime.format(new Date(selected.start))} – ${eventTime.format(new Date(selected.end))}`}
          </p>
          <p>{eventCalendar.name}</p>
          {selected.zone && <p>Time zone · {selected.zone}</p>}
          {selected.location && <p>{selected.location}</p>}
          {selected.description && (
            <p className="calendar-details__description">
              {selected.description}
            </p>
          )}
          {selected.guests.length > 0 && (
            <details className="settings-details">
              <summary>Guests ({selected.guests.length})</summary>
              <ul>
                {[...new Set(selected.guests)].map((guest) => (
                  <li key={guest}>{guest}</li>
                ))}
              </ul>
            </details>
          )}
          <div className="calendar__controls">
            <a
              href={selected.url ?? GOOGLE_CALENDAR_URL}
              target="_blank"
              rel="noreferrer"
            >
              Open in Google Calendar
            </a>
            {selected.meet && (
              <a href={selected.meet} target="_blank" rel="noreferrer">
                Join Google Meet
              </a>
            )}
          </div>
        </article>
      ) : (
        <div className="calendar__main">
          <SegmentedControl
            label="Calendar view"
            value={view}
            options={calendarViews}
            onChange={(view) => setData({ ...data, view })}
          />
          <div className="calendar__period">
            <div className="calendar__controls">
              <button
                type="button"
                className="calendar__icon"
                aria-label="Previous period"
                onClick={() => setDate(movePeriod(date, view, -1))}
              >
                <ChevronLeft size={16} aria-hidden />
              </button>
              <button
                type="button"
                className="calendar__icon"
                aria-label="Next period"
                onClick={() => setDate(movePeriod(date, view, 1))}
              >
                <ChevronRight size={16} aria-hidden />
              </button>
            </div>
            <strong>{period}</strong>
            <button
              type="button"
              className="button"
              onClick={() => setDate(new Date())}
            >
              Today
            </button>
          </div>
          <div className="calendar__search">
            <input
              type="search"
              aria-label="Search events in this view"
              placeholder="Search this view"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          {errors.length > 0 && (
            <p role="alert" className="calendar__error">
              {errors.join(" ")}
            </p>
          )}
          {loading && !events && (
            <p className="calendar__empty" role="status">
              Loading events…
            </p>
          )}
          {calendars.length === 0 ? (
            <p className="calendar__empty">
              Select calendars in this widget’s settings.
            </p>
          ) : (
            <CalendarViews
              view={view}
              expanded={expanded}
              days={range.days}
              date={date}
              today={now}
              events={filtered}
              colors={new Map(calendars.map(({ id, color }) => [id, color]))}
              selectDay={setDate}
              selectEvent={setSelected}
            />
          )}
        </div>
      )}
    </>
  );
  return expanded ? (
    <>
      <CalendarTitle />
      <ExpandedCalendar onClose={() => setExpanded(false)}>
        {content}
      </ExpandedCalendar>
    </>
  ) : (
    content
  );
}

function ExpandedCalendar({
  children,
  onClose,
}: {
  children: ReactNode;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!element.open) element.showModal();
    return () => element.close();
  }, []);
  return createPortal(
    <dialog
      className="calendar-expanded"
      ref={dialog}
      aria-labelledby={heading}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <span className="visually-hidden" id={heading}>
        Expanded Google Calendar
      </span>
      {children}
    </dialog>,
    document.body,
  );
}
