import { storage } from "wxt/utils/storage";

import type { HabiticaAccount } from "./api";

// Account credentials stay on this device, outside widget data and backups.
export const habiticaAccountItem = storage.defineItem<HabiticaAccount | null>(
  "local:habitica-account",
  { fallback: null },
);
