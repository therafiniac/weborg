import { useState } from "react";

import { useStorageItem } from "@/core/storage/useStorageItem";
import type { WidgetSettingsProps } from "@/core/widgets/types";
import { requestIntegrationAccess } from "@/core/widgets/integrationAccess";
import { CheckboxField, RangeField, SelectField } from "@/ui/fields";

import type { CalendarData } from ".";
import CalendarFeedForm from "./CalendarFeedForm";
import {
  calendarDisplayDefaults,
  calendarSize,
  GOOGLE_CALENDAR_ORIGIN,
} from "./config";
import { calendarViews } from "./dates";
import {
  calendarFeedsItem,
  removeCalendarFeed,
  updateCalendarFeed,
  visibleCalendarFeeds,
} from "./storage";
import "./Calendar.css";

export default function CalendarSettings({
  data,
  setData,
}: WidgetSettingsProps<CalendarData>) {
  const [feeds] = useStorageItem(calendarFeedsItem);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const selected = visibleCalendarFeeds(feeds ?? [], data.calendars).map(
    ({ id }) => id,
  );
  const change = (operation: Promise<unknown>) => {
    setError("");
    void operation.catch(() =>
      setError("Could not save the calendar settings."),
    );
  };

  return (
    <>
      {feeds && feeds.length > 0 && (
        <>
          <fieldset className="calendar-settings__calendars">
            <legend>Connected calendars</legend>
            {feeds.map((feed) => (
              <div key={feed.id} className="calendar-settings__source">
                <CheckboxField
                  label={feed.name}
                  checked={selected.includes(feed.id)}
                  onChange={(show) =>
                    setData({
                      ...data,
                      calendars: show
                        ? [...selected, feed.id]
                        : selected.filter((id) => id !== feed.id),
                    })
                  }
                />
                <input
                  type="color"
                  aria-label={`Color for ${feed.name}`}
                  value={feed.color}
                  onChange={(event) =>
                    change(
                      updateCalendarFeed(feed.id, {
                        color: event.target.value,
                      }),
                    )
                  }
                />
                <button
                  type="button"
                  className="button button--danger"
                  aria-label={`Remove ${feed.name}`}
                  onClick={() => change(removeCalendarFeed(feed.id))}
                >
                  Remove
                </button>
              </div>
            ))}
          </fieldset>
          <div className="calendar__controls">
            {!adding && (
              <button
                type="button"
                className="button button--primary"
                onClick={() => setAdding(true)}
              >
                Add another calendar
              </button>
            )}
            <button
              type="button"
              className="button"
              onClick={() => {
                setError("");
                void requestIntegrationAccess(GOOGLE_CALENDAR_ORIGIN)
                  .then((allowed) => {
                    if (!allowed) setError("Calendar access was declined.");
                  })
                  .catch(() => setError("Could not restore calendar access."));
              }}
            >
              Allow calendar access
            </button>
          </div>
        </>
      )}
      {feeds && (feeds.length === 0 || adding) && (
        <CalendarFeedForm
          onCancel={feeds.length ? () => setAdding(false) : undefined}
          onAdded={(id) => {
            if (Array.isArray(data.calendars))
              setData({ ...data, calendars: [...selected, id] });
            setAdding(false);
          }}
        />
      )}
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
      <SelectField
        label="Calendar view"
        value={data.view}
        options={calendarViews}
        onChange={(view) => setData({ ...data, view })}
      />
      <RangeField
        label="Widget width"
        value={data.width}
        min={calendarSize.width.min}
        max={calendarSize.width.max}
        step={10}
        unit="px"
        onChange={(width) => setData({ ...data, width })}
      />
      <RangeField
        label="Widget height"
        value={data.height}
        min={calendarSize.height.min}
        max={calendarSize.height.max}
        step={10}
        unit="px"
        onChange={(height) => setData({ ...data, height })}
      />
      <div className="calendar__controls">
        <button
          type="button"
          className="button"
          disabled={
            data.view === calendarDisplayDefaults.view &&
            data.width === calendarDisplayDefaults.width &&
            data.height === calendarDisplayDefaults.height
          }
          onClick={() => setData({ ...data, ...calendarDisplayDefaults })}
        >
          Reset to default
        </button>
      </div>
      <CheckboxField
        label="Hide events when a new tab opens"
        checked={data.hideOnOpen}
        onChange={(hideOnOpen) => setData({ ...data, hideOnOpen })}
      />
    </>
  );
}
