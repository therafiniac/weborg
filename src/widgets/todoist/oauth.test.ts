import { webcrypto } from "node:crypto";
import { fakeBrowser } from "wxt/testing/fake-browser";

import { sessionItem } from "./connection";
import { getAccessToken, signInToTodoist } from "./oauth";

const redirect = "https://weborg.chromiumapp.org/";
const tokens = {
  access_token: "first-access",
  refresh_token: "first-refresh",
  expires_in: 3600,
  scope: "data:read_write data:delete",
};

beforeEach(() => {
  fakeBrowser.reset();
  vi.stubGlobal("crypto", webcrypto);
  vi.spyOn(fakeBrowser.identity, "getRedirectURL").mockReturnValue(redirect);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("registers a public client and exchanges a verified authorization code with PKCE", async () => {
  const launch = vi
    .spyOn(fakeBrowser.identity, "launchWebAuthFlow")
    .mockImplementation(async ({ url }) => {
      const state = new URL(url).searchParams.get("state");
      return `${redirect}?code=test-code&state=${state}`;
    });
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(
      Response.json({ client_id: "test-client" }, { status: 201 }),
    )
    .mockResolvedValueOnce(Response.json(tokens));
  vi.stubGlobal("fetch", request);

  const { account, session } = await signInToTodoist();

  const authorization = new URL(launch.mock.calls[0]![0].url);
  const registration = JSON.parse(String(request.mock.calls[0]![1]?.body));
  expect(registration).toMatchObject({
    redirect_uris: [redirect],
    token_endpoint_auth_method: "none",
  });
  const exchange = new URLSearchParams(String(request.mock.calls[1]![1]?.body));
  expect(exchange.get("code")).toBe("test-code");
  expect(exchange.has("client_secret")).toBe(false);
  const verifier = exchange.get("code_verifier")!;
  const hash = await webcrypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier),
  );
  expect(authorization.searchParams.get("code_challenge")).toBe(
    Buffer.from(hash).toString("base64url"),
  );
  expect(account).toMatchObject({ canWrite: true, canDelete: true });
  expect(session).toMatchObject({
    id: account.id,
    clientId: "test-client",
    accessToken: "first-access",
    refreshToken: "first-refresh",
  });
});

it("rejects a mismatched state before exchanging credentials", async () => {
  vi.spyOn(fakeBrowser.identity, "launchWebAuthFlow").mockImplementation(
    async () => `${redirect}?code=test-code&state=incorrect`,
  );
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValue(Response.json({ client_id: "test-client" }));
  vi.stubGlobal("fetch", request);

  await expect(signInToTodoist()).rejects.toThrow("invalid sign-in response");
  expect(request).toHaveBeenCalledTimes(1);
});

it("refreshes an expired session and persists the rotated credential", async () => {
  const request = vi.fn<typeof fetch>().mockResolvedValue(
    Response.json({
      ...tokens,
      access_token: "new-access",
      refresh_token: "new-refresh",
    }),
  );
  vi.stubGlobal("fetch", request);
  await sessionItem.setValue({
    id: "session",
    clientId: "client",
    accessToken: "old-access",
    refreshToken: "old-refresh",
    expiresAt: 0,
  });

  await expect(getAccessToken("session")).resolves.toBe("new-access");
  await expect(getAccessToken("session")).resolves.toBe("new-access");
  expect(request).toHaveBeenCalledTimes(1);
  expect(String(request.mock.calls[0]![1]?.body)).toContain(
    "refresh_token=old-refresh",
  );
  expect(await sessionItem.getValue()).toMatchObject({
    refreshToken: "new-refresh",
  });
});
