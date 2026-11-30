import { storage } from "wxt/utils/storage";

import type { PasswordRecord } from "@/core/security/password";

import type { TodoistProject, TodoistTask } from "./api";
import {
  accountKey,
  sessionItem,
  tokenItem,
  withAccountLock,
  type TodoistConnection,
  type TodoistSession,
} from "./connection";

export { tokenItem } from "./connection";

export interface CachedTasks {
  tasks: TodoistTask[];
  fetchedAt: number;
}

/** Last tasks per filter, shown while loading or offline. */
export const cacheItem = storage.defineItem<Record<string, CachedTasks>>(
  "local:todoist-cache",
  { fallback: {} },
);

const MAX_CACHED_FILTERS = 5;

export async function saveCache(filter: string, tasks: TodoistTask[]) {
  const current = await cacheItem.getValue();
  const entries = Object.entries({
    ...current,
    [filter]: { tasks, fetchedAt: Date.now() },
  })
    .sort(([, a], [, b]) => b.fetchedAt - a.fetchedAt)
    .slice(0, MAX_CACHED_FILTERS);
  await cacheItem.setValue(Object.fromEntries(entries));
}

/** Project names, for highlighting #project and naming where tasks went. */
export const projectsItem = storage.defineItem<{
  projects: TodoistProject[];
  fetchedAt: number;
} | null>("local:todoist-projects", { fallback: null });

/** Label names, for the label picker. */
export const labelsItem = storage.defineItem<{
  labels: string[];
  fetchedAt: number;
} | null>("local:todoist-labels", { fallback: null });

/** Everything cached from the account; used when disconnecting. */
export async function clearTodoistCache() {
  await Promise.all([
    cacheItem.setValue({}),
    projectsItem.setValue(null),
    labelsItem.setValue(null),
  ]);
}

export function saveConnection(
  connection: TodoistConnection,
  session: TodoistSession | null = null,
) {
  return withAccountLock(async () => {
    await clearTodoistCache();
    await storage.setItems([
      { item: sessionItem, value: session },
      { item: tokenItem, value: connection },
    ]);
  });
}

export function cacheForAccount(
  connection: TodoistConnection,
  save: () => Promise<void>,
) {
  return withAccountLock(async () => {
    if (accountKey(await tokenItem.getValue()) === accountKey(connection))
      await save();
  });
}

/**
 * Optional password just for showing hidden tasks, when the user wants it
 * separate from the Weborg password. Local only, never in backups.
 */
export const todoistPasswordItem = storage.defineItem<PasswordRecord | null>(
  "local:todoist-password",
  { fallback: null },
);
