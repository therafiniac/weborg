import { storage } from "wxt/utils/storage";
import type { PasswordRecord } from "@/core/security/password";

import type { HabiticaAccount } from "./api";

// Account credentials stay on this device, outside widget data and backups.
export const habiticaAccountItem = storage.defineItem<HabiticaAccount | null>(
  "local:habitica-account",
  { fallback: null },
);

export const habiticaPasswordItem = storage.defineItem<PasswordRecord | null>(
  "local:habitica-password",
  { fallback: null },
);
