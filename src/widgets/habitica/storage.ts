import { storage } from "wxt/utils/storage";

import type { HabiticaAccount, HabiticaKind, HabiticaTask } from "./api";

// Account credentials stay on this device, outside widget data and backups.
export const habiticaAccountItem = storage.defineItem<HabiticaAccount | null>(
  "local:habitica-account",
  { fallback: null },
);

export type HabiticaCounts = Record<Exclude<HabiticaKind, "daily">, number> & {
  dueDaily?: number;
};

// Counts are enough to render the hidden view before the network responds.
export const habiticaCountsItem = storage.defineItem<{
  userId: string;
  counts: HabiticaCounts;
} | null>("local:habitica-counts", { fallback: null });

export function countHabiticaItems(
  tasks: readonly HabiticaTask[],
): HabiticaCounts {
  const counts = { todo: 0, habit: 0, dueDaily: 0 };
  for (const task of tasks) {
    if (task.kind === "daily") {
      if (task.dueToday) counts.dueDaily++;
    } else if (task.kind !== "todo" || !task.completed) {
      counts[task.kind]++;
    }
  }
  return counts;
}

function withHabiticaStorage(work: () => Promise<void>) {
  return navigator.locks?.request("weborg-habitica-account", work) ?? work();
}

export function saveHabiticaConnection(
  account: HabiticaAccount | null,
  tasks: readonly HabiticaTask[] = [],
) {
  return withHabiticaStorage(() =>
    storage.setItems([
      { item: habiticaAccountItem, value: account },
      {
        item: habiticaCountsItem,
        value: account
          ? { userId: account.userId, counts: countHabiticaItems(tasks) }
          : null,
      },
    ]),
  );
}

export function cacheHabiticaCounts(
  account: HabiticaAccount,
  tasks: readonly HabiticaTask[],
) {
  return withHabiticaStorage(async () => {
    const connected = await habiticaAccountItem.getValue();
    if (
      connected?.userId === account.userId &&
      connected.token === account.token
    ) {
      await habiticaCountsItem.setValue({
        userId: account.userId,
        counts: countHabiticaItems(tasks),
      });
    }
  });
}
