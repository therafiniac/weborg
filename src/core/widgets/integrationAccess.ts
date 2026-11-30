import { browser } from "wxt/browser";

type AccessRequest = Parameters<typeof browser.permissions.request>[0] & {
  data_collection?: string[];
};

function accessRequest(origin: string): AccessRequest {
  return {
    origins: [origin],
    ...(import.meta.env.FIREFOX && { data_collection: ["authenticationInfo"] }),
  };
}

export function hasIntegrationAccess(origin: string) {
  return browser.permissions.contains(accessRequest(origin));
}

/** Call during the user's click, before waiting for any other work. */
export function requestIntegrationAccess(origin: string) {
  return browser.permissions.request(accessRequest(origin));
}
