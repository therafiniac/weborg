import { browser } from "wxt/browser";
import { storage } from "wxt/utils/storage";

import { isRecord } from "@/core/storage/guards";

import {
  sessionItem,
  withAccountLock,
  type TodoistAccount,
  type TodoistSession,
} from "./connection";
import { TodoistError } from "./errors";

const SCOPE = "data:read_write data:delete";
const registration = storage.defineItem<{
  redirectUri: string;
  clientId: string;
} | null>("local:todoist-oauth-client", { fallback: null });

const expired = () =>
  new TodoistError("auth", "Todoist sign-in expired. Reconnect in settings.");

async function post(path: string, body: URLSearchParams | string) {
  let response: Response;
  try {
    response = await fetch(`https://api.todoist.com/oauth/${path}`, {
      method: "POST",
      headers: {
        "Content-Type":
          typeof body === "string"
            ? "application/json"
            : "application/x-www-form-urlencoded",
      },
      body,
      redirect: "error",
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new TodoistError("network", "Could not reach Todoist.");
  }
  if (response.status === 429)
    throw new TodoistError("rate", "Too many requests. Try again shortly.");
  if (!response.ok) {
    if (path === "access_token" && response.status < 500) throw expired();
    throw new TodoistError(
      "server",
      `Todoist sign-in failed (${response.status}).`,
    );
  }
  const result: unknown = await response.json().catch(() => null);
  if (!isRecord(result))
    throw new TodoistError(
      "server",
      "Todoist returned an invalid sign-in response.",
    );
  return result;
}

function register(redirectUri: string): Promise<string> {
  return withAccountLock(async () => {
    const existing = await registration.getValue();
    if (existing?.redirectUri === redirectUri) return existing.clientId;

    const result = await post(
      "register",
      JSON.stringify({
        client_name: "Weborg",
        client_uri: "https://github.com/therafiniac/weborg",
        redirect_uris: [redirectUri],
        scope: SCOPE,
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
      }),
    );
    if (typeof result.client_id !== "string" || !result.client_id)
      throw new TodoistError(
        "server",
        "Todoist did not register Weborg for sign-in.",
      );

    await registration.setValue({ redirectUri, clientId: result.client_id });
    return result.client_id;
  });
}

function base64url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

async function exchange(clientId: string, params: Record<string, string>) {
  const result = await post(
    "access_token",
    new URLSearchParams({ client_id: clientId, ...params }),
  );
  const { access_token, refresh_token, expires_in, scope } = result;
  if (
    typeof access_token !== "string" ||
    !access_token ||
    typeof refresh_token !== "string" ||
    !refresh_token ||
    typeof expires_in !== "number" ||
    !Number.isFinite(expires_in) ||
    expires_in <= 0
  )
    throw new TodoistError(
      "auth",
      "Todoist did not issue a renewable session. Please reconnect.",
    );

  return {
    accessToken: access_token,
    refreshToken: refresh_token,
    expiresAt: Date.now() + expires_in * 1000,
    scopes: typeof scope === "string" ? scope.split(/[\s,]+/) : [],
  };
}

export async function signInToTodoist(): Promise<{
  account: TodoistAccount;
  session: TodoistSession;
}> {
  const redirectUri = browser.identity.getRedirectURL();
  const clientId = await register(redirectUri);
  const state = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = base64url(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)),
    ),
  );
  const url = new URL("https://app.todoist.com/oauth/authorize");
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: SCOPE.replaceAll(" ", ","),
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();

  const redirect = await browser.identity
    .launchWebAuthFlow({ url: url.href, interactive: true })
    .catch(() => undefined);
  if (!redirect)
    throw new TodoistError(
      "auth",
      "Todoist sign-in did not finish. Try again.",
    );

  const returned = new URL(redirect);
  const expected = new URL(redirectUri);
  if (
    returned.origin !== expected.origin ||
    returned.pathname !== expected.pathname ||
    returned.searchParams.get("state") !== state
  )
    throw new TodoistError(
      "auth",
      "Todoist returned an invalid sign-in response.",
    );

  const code = returned.searchParams.get("code");
  if (!code || returned.searchParams.has("error"))
    throw new TodoistError("auth", "Todoist did not grant access.");

  const { scopes, ...tokens } = await exchange(clientId, {
    code,
    code_verifier: verifier,
    grant_type: "authorization_code",
    redirect_uri: redirectUri,
  });
  const canWrite = scopes.includes("data:read_write");
  if (!canWrite && !scopes.includes("data:read"))
    throw new TodoistError(
      "auth",
      "Todoist did not grant access to read tasks.",
    );

  const id = crypto.randomUUID();
  return {
    account: { id, canWrite, canDelete: scopes.includes("data:delete") },
    session: { id, clientId, ...tokens },
  };
}

export async function getAccessToken(id: string): Promise<string> {
  const current = await sessionItem.getValue();
  if (current?.id !== id) throw expired();
  const stillValid = (session: TodoistSession) =>
    session.expiresAt > Date.now() + 30_000;
  if (stillValid(current)) return current.accessToken;

  return withAccountLock(async () => {
    const latest = await sessionItem.getValue();
    if (latest?.id !== id) throw expired();
    if (stillValid(latest)) return latest.accessToken;
    const refreshed = await exchange(latest.clientId, {
      grant_type: "refresh_token",
      refresh_token: latest.refreshToken,
    });
    // Reset or restore can clear storage even while a request is in flight.
    if ((await sessionItem.getValue())?.id !== id) throw expired();
    const { accessToken, refreshToken, expiresAt } = refreshed;
    await sessionItem.setValue({
      ...latest,
      accessToken,
      refreshToken,
      expiresAt,
    });
    return accessToken;
  });
}
