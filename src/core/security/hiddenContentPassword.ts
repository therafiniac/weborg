import { useEffect } from "react";
import { storage } from "wxt/utils/storage";

import { isRecord } from "@/core/storage/guards";
import { normalizeSettings, settingsItem } from "@/core/storage/settings";
import { useStorageItem } from "@/core/storage/useStorageItem";
import { widgetDataKey } from "@/core/widgets/data";
import {
  isPasswordRecord,
  securityItem,
  type PasswordRecord,
} from "./password";

/** A stored object also records when migration finished without a password. */
export const hiddenContentPasswordItem = storage.defineItem<{
  password: PasswordRecord | null;
}>("local:hidden-content-password");

async function legacyPassword(): Promise<PasswordRecord | null> {
  const { widgets } = normalizeSettings(await settingsItem.getValue());
  const taskWidgets = widgets.filter(
    ({ type }) => type === "todoist" || type === "habitica",
  );
  const widgetData = await storage.getItems(
    taskWidgets.map(({ id }) => widgetDataKey(id)),
  );
  const modes = taskWidgets.map(({ type }, index) => {
    const data: unknown = widgetData[index]?.value;
    return { type, mode: isRecord(data) ? data.showPassword : undefined };
  });

  // Prefer a dedicated hidden-content password to the page unlock password.
  for (const type of ["todoist", "habitica"]) {
    if (
      !modes.some((entry) => entry.type === type && entry.mode === "separate")
    )
      continue;
    const password: unknown = await storage.getItem(`local:${type}-password`);
    if (isPasswordRecord(password)) return password;
  }
  if (modes.some(({ mode }) => mode === "weborg"))
    return (await securityItem.getValue()).password;
  return null;
}

let initialization: Promise<void> | undefined;

function initializePassword(): Promise<void> {
  const initialize = async () => {
    if ((await hiddenContentPasswordItem.getValue()) !== null) return;
    await hiddenContentPasswordItem.setValue({
      password: await legacyPassword(),
    });
  };
  return (initialization ??= Promise.resolve(
    navigator.locks?.request("weborg-hidden-content-password", initialize) ??
      initialize(),
  ).finally(() => {
    initialization = undefined;
  }));
}

/** Undefined until storage and any upgrade have finished. */
export function useHiddenContentPassword() {
  const [saved] = useStorageItem(hiddenContentPasswordItem);
  useEffect(() => {
    if (saved === null)
      initializePassword().catch((error: unknown) =>
        console.error(
          "Weborg: failed to initialize hidden content password",
          error,
        ),
      );
  }, [saved]);
  return saved?.password;
}
