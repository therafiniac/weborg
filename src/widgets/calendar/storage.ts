import { storage } from "wxt/utils/storage";

export interface CalendarFeed {
  id: string;
  name: string;
  url: string;
  color: string;
}

export interface CalendarSnapshot {
  body: string;
  fetchedAt: number;
  etag?: string;
  modified?: string;
}

export const calendarFeedsItem = storage.defineItem<CalendarFeed[]>(
  "local:google-calendar-feeds",
  { fallback: [] },
);

// Addresses and event data are device-local and do not go into Weborg backups.
export const calendarFeedCacheItem = storage.defineItem<
  Record<string, CalendarSnapshot>
>("local:google-calendar-feed-cache", { fallback: {} });

export async function withCalendarLock<T>(work: () => Promise<T>): Promise<T> {
  return (
    navigator.locks?.request("weborg-google-calendar-feeds", work) ?? work()
  );
}

function boundedCache(entries: Record<string, CalendarSnapshot>) {
  let remaining = 4_000_000;
  return Object.fromEntries(
    Object.entries(entries)
      .sort((a, b) => b[1].fetchedAt - a[1].fetchedAt)
      .filter(([, entry]) => {
        const size = entry.body.length * 2;
        if (size > remaining) return false;
        remaining -= size;
        return true;
      }),
  );
}

export function saveCalendarFeed(
  url: string,
  name: string,
  snapshot: CalendarSnapshot,
) {
  return withCalendarLock(async () => {
    const feeds = await calendarFeedsItem.getValue();
    if (feeds.some((feed) => feed.url === url))
      throw new Error("This calendar is already connected.");
    const colors = [
      "#8b92df",
      "#42a991",
      "#eea967",
      "#b775ae",
      "#699bd6",
      "#c1ae55",
    ];
    const id = crypto.randomUUID();
    const feed = {
      id,
      url,
      name,
      color: colors[feeds.length % colors.length]!,
    };
    const cache = await calendarFeedCacheItem.getValue();
    await storage.setItems([
      { item: calendarFeedsItem, value: [...feeds, feed] },
      {
        item: calendarFeedCacheItem,
        value: boundedCache({ ...cache, [id]: snapshot }),
      },
    ]);
    return id;
  });
}

export function updateCalendarFeed(
  id: string,
  change: Pick<Partial<CalendarFeed>, "name" | "color">,
) {
  return withCalendarLock(async () => {
    const feeds = await calendarFeedsItem.getValue();
    await calendarFeedsItem.setValue(
      feeds.map((feed) => (feed.id === id ? { ...feed, ...change } : feed)),
    );
  });
}

export function removeCalendarFeed(id: string) {
  return withCalendarLock(async () => {
    const feeds = await calendarFeedsItem.getValue();
    const cache = await calendarFeedCacheItem.getValue();
    delete cache[id];
    await storage.setItems([
      {
        item: calendarFeedsItem,
        value: feeds.filter((feed) => feed.id !== id),
      },
      { item: calendarFeedCacheItem, value: cache },
    ]);
  });
}

export function saveCalendarSnapshots(
  entries: Record<string, CalendarSnapshot>,
) {
  return withCalendarLock(async () => {
    const feeds = await calendarFeedsItem.getValue();
    const cache = await calendarFeedCacheItem.getValue();
    for (const { id } of feeds) {
      const next = entries[id];
      if (next && next.fetchedAt >= (cache[id]?.fetchedAt ?? 0))
        cache[id] = next;
    }
    await calendarFeedCacheItem.setValue(boundedCache(cache));
  });
}

export function visibleCalendarFeeds(
  feeds: CalendarFeed[],
  selected: string[] | null,
) {
  if (!Array.isArray(selected)) return feeds;
  return feeds.filter(({ id }) => selected.includes(id));
}
