import type { CalendarSnapshot } from "./storage";

const maxBytes = 8 * 1024 * 1024;

export function privateCalendarLink(value: string): string {
  try {
    const url = new URL(value.trim());
    if (
      url.origin === "https://calendar.google.com" &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      /^\/calendar\/ical\/[^/]+\/private-[A-Za-z0-9_-]+\/basic\.ics$/.test(
        url.pathname,
      )
    )
      return url.href;
  } catch {
    // Use the same error for malformed and unsupported links.
  }
  throw new Error(
    "Paste the Secret address in iCal format from Google Calendar.",
  );
}

export async function fetchCalendarFeed(
  link: string,
  previous?: CalendarSnapshot,
  signal?: AbortSignal,
): Promise<CalendarSnapshot> {
  const url = privateCalendarLink(link);
  const headers = new Headers();
  if (previous?.etag) headers.set("If-None-Match", previous.etag);
  else if (previous?.modified)
    headers.set("If-Modified-Since", previous.modified);
  const timeout = AbortSignal.timeout(20_000);
  let response: Response;
  try {
    response = await fetch(url, {
      headers,
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch {
    throw new Error("Could not reach Google Calendar. Try again.");
  }
  if (response.status === 304 && previous)
    return { ...previous, fetchedAt: Date.now() };
  if (!response.ok)
    throw new Error(
      response.status === 404 || response.status === 403
        ? "This calendar link is unavailable. Copy a new secret address from Google Calendar."
        : "Google Calendar could not load this calendar. Try again.",
    );
  if (!response.body)
    throw new Error("Google returned an empty calendar response.");
  if (Number(response.headers.get("Content-Length")) > maxBytes)
    throw new Error("This calendar is too large to load.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  const chunks: string[] = [];
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new Error("This calendar is too large to load.");
      }
      chunks.push(decoder.decode(value, { stream: true }));
    }
    chunks.push(decoder.decode());
  } finally {
    reader.releaseLock();
  }
  return {
    body: chunks.join(""),
    fetchedAt: Date.now(),
    etag: response.headers.get("ETag") ?? undefined,
    modified: response.headers.get("Last-Modified") ?? undefined,
  };
}
