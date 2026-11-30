import { storage } from "wxt/utils/storage";

export interface TodoistAccount {
  id: string;
  canWrite: boolean;
  canDelete: boolean;
}

/** Strings preserve personal tokens saved by existing installations. */
export type TodoistConnection = string | TodoistAccount;

export interface TodoistSession {
  id: string;
  clientId: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export const tokenItem = storage.defineItem<TodoistConnection>(
  "local:todoist-token",
  { fallback: "" },
);

// Rotating credentials stay local and outside widget backups. Updating them
// separately avoids reloading every widget and closing forms on token refresh.
export const sessionItem = storage.defineItem<TodoistSession | null>(
  "local:todoist-session",
  { fallback: null },
);

export const accountKey = (connection: TodoistConnection) =>
  typeof connection === "string" ? connection : connection.id;

/** A refresh token is single-use. Serialize refresh and disconnect across tabs. */
export async function withAccountLock<T>(work: () => Promise<T>): Promise<T> {
  return navigator.locks?.request("weborg-todoist-account", work) ?? work();
}
