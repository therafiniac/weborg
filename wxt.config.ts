import { defineConfig } from "wxt";
import { GOOGLE_CALENDAR_ORIGIN } from "./src/widgets/calendar/config";
import {
  WEATHER_FORECAST_ORIGIN,
  WEATHER_SEARCH_ORIGIN,
} from "./src/core/weather/config";

// See https://wxt.dev/api/config.html
export default defineConfig({
  srcDir: "src",
  modules: ["@wxt-dev/module-react"],
  zip: {
    // Source zip for Mozilla's review: never ship signed builds, local
    // config or a stray pnpm lockfile (the project uses npm)
    excludeSources: [
      "web-ext-artifacts/**",
      "web-ext.config.ts",
      "pnpm-lock.yaml",
    ],
  },
  // Use Manifest V3 for Firefox too (WXT defaults Firefox to MV2)
  manifestVersion: 3,
  manifest: ({ browser }) => ({
    name: "Weborg",
    description:
      "A simple, feature-rich new tab page you can customise without code.",
    permissions: ["storage", "identity"],
    optional_host_permissions: [
      "https://api.todoist.com/*",
      "https://habitica.com/*",
      GOOGLE_CALENDAR_ORIGIN,
      WEATHER_FORECAST_ORIGIN,
      WEATHER_SEARCH_ORIGIN,
    ],
    ...(browser === "firefox" && {
      // Offer Weborg as the homepage too. Firefox asks the user once
      // ("Keep Changes" / "Restore Settings") and remembers the answer;
      // it can be undone any time in Settings → Home.
      chrome_settings_overrides: { homepage: "newtab.html" },
      browser_specific_settings: {
        gecko: {
          // Permanent add-on ID: never change it, or Firefox treats the
          // add-on as a different one and settings do not carry over
          id: "weborg@therafiniac.dev",
          // data_collection_permissions needs Firefox 140+ (also the current ESR)
          strict_min_version: "140.0",
          // Integrations send data to their service only after user consent.
          data_collection_permissions: {
            required: ["none"],
            optional: ["authenticationInfo", "locationInfo"],
          },
        },
      },
    }),
  }),
});
