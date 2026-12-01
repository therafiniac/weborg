import { isRecord } from "@/core/storage/guards";

export const HABITICA_ORIGIN = "https://habitica.com/*";
export const HABITICA_SETTINGS_URL =
  "https://habitica.com/user/settings/siteData";

// Habitica requires the tool creator's public User ID in X-Client.
const creatorId =
  import.meta.env.WXT_HABITICA_CREATOR_ID?.trim() ??
  "127a37a1-f5fd-429a-b189-86ccffb2b0b9";
export const habiticaAvailable =
  typeof creatorId === "string" &&
  /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(creatorId);

export interface HabiticaAccount {
  userId: string;
  token: string;
}

export type HabiticaKind = "daily" | "todo" | "habit";
export type ScoreDirection = "up" | "down";

export interface HabiticaTask {
  id: string;
  text: string;
  kind: HabiticaKind;
  completed: boolean;
  dueToday: boolean;
  up: boolean;
  down: boolean;
}

async function request(
  { userId, token }: HabiticaAccount,
  path: string,
  method: "GET" | "POST",
) {
  if (!habiticaAvailable)
    throw new Error("Habitica is unavailable in this build.");

  let response: Response;
  try {
    response = await fetch(`https://habitica.com/api/v3${path}`, {
      method,
      headers: {
        "X-API-User": userId,
        "X-API-Key": token,
        "X-Client": `${creatorId}-Weborg`,
      },
      redirect: "error",
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new Error("Could not reach Habitica. Try again.");
  }

  if (response.status === 401)
    throw new Error(
      "Habitica rejected the credentials or action. Check your connection and try again.",
    );
  if (response.status === 429)
    throw new Error(
      "Habitica is receiving too many requests. Try again shortly.",
    );
  if (!response.ok)
    throw new Error(
      `Habitica could not complete the request (${response.status}).`,
    );

  const result: unknown = await response.json().catch(() => null);
  if (!isRecord(result) || result.success !== true)
    throw new Error("Habitica returned an unreadable response.");
  return { status: response.status, data: result.data };
}

export async function fetchHabiticaTasks(account: HabiticaAccount) {
  // Ask Habitica to recalculate due dates using the account's day-start settings.
  const query = new URLSearchParams({ dueDate: new Date().toISOString() });
  const { data } = await request(account, `/tasks/user?${query}`, "GET");
  if (!Array.isArray(data))
    throw new Error("Habitica did not return a task list.");

  return data.flatMap((value: unknown): HabiticaTask[] => {
    if (!isRecord(value)) return [];
    const id = typeof value.id === "string" ? value.id : value._id;
    const { type, text } = value;
    if (
      typeof id !== "string" ||
      typeof text !== "string" ||
      (type !== "daily" && type !== "todo" && type !== "habit")
    )
      return [];
    return [
      {
        id,
        text,
        kind: type,
        completed: value.completed === true,
        dueToday: value.isDue === true,
        up: value.up !== false,
        down: value.down !== false,
      },
    ];
  });
}

export async function scoreHabiticaTask(
  account: HabiticaAccount,
  id: string,
  direction: ScoreDirection,
) {
  const { status, data } = await request(
    account,
    `/tasks/${encodeURIComponent(id)}/score/${direction}`,
    "POST",
  );
  return status === 202 || (isRecord(data) && data.requiresApproval === true)
    ? "pending"
    : "recorded";
}
