import { useState } from "react";

import { requestIntegrationAccess } from "@/core/widgets/integrationAccess";
import { TextField } from "@/ui/fields";

import { GOOGLE_CALENDAR_HELP, GOOGLE_CALENDAR_ORIGIN } from "./config";
import { fetchCalendarFeed, privateCalendarLink } from "./feed";
import { parseCalendarFeed } from "./ical";
import { saveCalendarFeed } from "./storage";

export default function CalendarFeedForm({
  onAdded,
  onCancel,
}: {
  onAdded?: (id: string) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const connect = async () => {
    if (busy || !link.trim()) return;
    setError("");
    setBusy(true);
    try {
      const url = privateCalendarLink(link);
      if (!(await requestIntegrationAccess(GOOGLE_CALENDAR_ORIGIN)))
        throw new Error("Allow Weborg to read your calendar link.");
      const snapshot = await fetchCalendarFeed(url);
      let calendarName;
      try {
        calendarName = parseCalendarFeed(snapshot.body).name;
      } catch {
        throw new Error(
          "Google did not return an iCal calendar. Check the link and try again.",
        );
      }
      const id = await saveCalendarFeed(
        url,
        name.trim() || calendarName || "Google Calendar",
        snapshot,
      );
      setName("");
      setLink("");
      onAdded?.(id);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not add this calendar.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="calendar-feed-form"
      onSubmit={(event) => {
        event.preventDefault();
        void connect();
      }}
    >
      <p>
        Paste a <strong>Secret address in iCal format</strong> from Google
        Calendar.{" "}
        <a href={GOOGLE_CALENDAR_HELP} target="_blank" rel="noreferrer">
          Find the link
        </a>
      </p>
      <TextField
        label="Private calendar link"
        type="password"
        value={link}
        onChange={setLink}
      />
      <TextField
        label="Calendar name (optional)"
        value={name}
        onChange={setName}
        placeholder="Work, Personal…"
      />
      {error && (
        <p className="calendar__error" role="alert">
          {error}
        </p>
      )}
      <div className="calendar__controls">
        {onCancel && (
          <button
            type="button"
            className="button"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="button button--primary"
          disabled={busy || !link.trim()}
        >
          {busy ? "Checking calendar…" : "Add calendar"}
        </button>
      </div>
    </form>
  );
}
