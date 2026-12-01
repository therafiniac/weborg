import { useEffect, useMemo, useState } from "react";

import { useStorageItem } from "@/core/storage/useStorageItem";
import { hasIntegrationAccess } from "@/core/widgets/integrationAccess";

import { GOOGLE_CALENDAR_ORIGIN } from "./config";
import { fetchCalendarFeed } from "./feed";
import { calendarOccurrences, parseCalendarFeed } from "./ical";
import {
  calendarFeedCacheItem,
  saveCalendarSnapshots,
  type CalendarFeed,
  type CalendarSnapshot,
} from "./storage";

const maxAge = 15 * 60_000;

interface Result {
  key: string;
  revision: number;
  entries: Record<string, CalendarSnapshot>;
  errors: string[];
}

export function useCalendarEvents(feeds: CalendarFeed[], from: Date, to: Date) {
  const key = JSON.stringify(feeds.map(({ id }) => id));
  const start = from.getTime();
  const end = to.getTime();
  const [cache] = useStorageItem(calendarFeedCacheItem);
  const [result, setResult] = useState<Result | null>(null);
  const [revision, setRevision] = useState(0);
  const current = result?.key === key ? result : null;
  const entries = current?.entries;

  useEffect(() => {
    if (feeds.length === 0) return;
    const controller = new AbortController();
    const run = async () => {
      const saved = await calendarFeedCacheItem
        .getValue()
        .catch(() => ({}) as Record<string, CalendarSnapshot>);
      const loaded: Record<string, CalendarSnapshot> = {};
      const errors: string[] = [];
      const pending = feeds.filter(
        ({ id }) =>
          !(
            saved[id] &&
            saved[id].fetchedAt > revision &&
            Date.now() - saved[id].fetchedAt < maxAge
          ),
      );
      if (controller.signal.aborted) return;
      if (pending.length > 0) {
        if (await hasIntegrationAccess(GOOGLE_CALENDAR_ORIGIN)) {
          await Promise.all(
            pending.map(async ({ id, name, url }) => {
              try {
                const snapshot = await fetchCalendarFeed(
                  url,
                  saved[id],
                  controller.signal,
                );
                if (snapshot.body !== saved[id]?.body) {
                  try {
                    parseCalendarFeed(snapshot.body);
                  } catch {
                    throw new Error("Google did not return an iCal calendar.");
                  }
                }
                loaded[id] = snapshot;
              } catch (error) {
                errors.push(
                  `${name} — ${error instanceof Error ? error.message : "Could not refresh this calendar."}`,
                );
              }
            }),
          );
        } else {
          errors.push(
            "Calendar permission was removed. Restore access in this widget’s settings.",
          );
        }
      }
      if (controller.signal.aborted) return;
      setResult({ key, revision, entries: { ...saved, ...loaded }, errors });
      if (Object.keys(loaded).length > 0)
        saveCalendarSnapshots(loaded).catch(() =>
          console.error("Weborg: could not cache Calendar events."),
        );
    };
    run().catch(() => {
      if (!controller.signal.aborted)
        setResult({
          key,
          revision,
          entries: {},
          errors: ["Could not load the connected calendars."],
        });
    });
    return () => controller.abort();
  }, [feeds, key, revision]);

  const parsed = useMemo(
    () =>
      feeds.flatMap(({ id }) => {
        const saved = entries?.[id] ?? cache?.[id];
        if (!saved) return [];
        try {
          return [{ id, source: parseCalendarFeed(saved.body) }];
        } catch {
          return [];
        }
      }),
    [cache, entries, feeds],
  );

  const results = useMemo(
    () =>
      parsed.map(({ id, source }) =>
        calendarOccurrences(source, id, new Date(start), new Date(end)),
      ),
    [parsed, start, end],
  );

  return {
    events:
      parsed.length || feeds.length === 0
        ? results.flatMap(({ events }) => events)
        : undefined,
    errors: [
      ...(current?.revision === revision ? current.errors : []),
      ...(results.some(({ truncated }) => truncated)
        ? ["Some repeating or malformed events could not be displayed."]
        : []),
    ],
    loading: feeds.length > 0 && current?.revision !== revision,
    refresh: () => setRevision(Date.now()),
  };
}
