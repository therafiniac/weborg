import { useState } from "react";

import { useStorageItem } from "@/core/storage/useStorageItem";
import { requestIntegrationAccess } from "@/core/widgets/integrationAccess";
import { TextField } from "@/ui/fields";

import {
  fetchHabiticaTasks,
  habiticaAvailable,
  HABITICA_ORIGIN,
  HABITICA_SETTINGS_URL,
} from "./api";
import { habiticaAccountItem, saveHabiticaConnection } from "./storage";

export default function HabiticaAccountSettings({
  onCancel,
}: {
  onCancel?: () => void;
}) {
  const [account] = useStorageItem(habiticaAccountItem);
  const [userId, setUserId] = useState("");
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const connect = async () => {
    const credentials = { userId: userId.trim(), token: token.trim() };
    if (!habiticaAvailable || !credentials.userId || !credentials.token || busy)
      return;
    setBusy(true);
    setError("");
    try {
      if (!(await requestIntegrationAccess(HABITICA_ORIGIN)))
        throw new Error("Allow Weborg to reach Habitica to load tasks.");
      const tasks = await fetchHabiticaTasks(credentials);
      await saveHabiticaConnection(credentials, tasks);
      setUserId("");
      setToken("");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not connect to Habitica.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {account ? (
        <div className="field">
          <span className="hint">Connected to Habitica.</span>
          <div>
            <button
              type="button"
              className="button"
              onClick={() => {
                void requestIntegrationAccess(HABITICA_ORIGIN)
                  .then((allowed) =>
                    setError(allowed ? "" : "Habitica access was declined."),
                  )
                  .catch(() => setError("Could not restore Habitica access."));
              }}
            >
              Allow site access
            </button>{" "}
            <button
              type="button"
              className="button button--danger"
              onClick={() => {
                void saveHabiticaConnection(null)
                  .then(() => setError(""))
                  .catch(() => setError("Could not disconnect Habitica."));
              }}
            >
              Disconnect
            </button>
          </div>
        </div>
      ) : account === null ? (
        <form
          className="field"
          onSubmit={(event) => {
            event.preventDefault();
            void connect();
          }}
        >
          <p className="hint">
            Copy your User ID and API token from{" "}
            <a href={HABITICA_SETTINGS_URL} target="_blank" rel="noreferrer">
              Habitica settings
            </a>
            . Credentials stay on this device.
          </p>
          <TextField
            label="Habitica User ID"
            value={userId}
            onChange={setUserId}
          />
          <TextField
            label="Habitica API token"
            type="password"
            value={token}
            onChange={setToken}
          />
          {!habiticaAvailable && (
            <p className="hint">
              This build needs the Weborg maintainer's Habitica User ID before
              it can connect.
            </p>
          )}
          <div className="habitica__actions">
            <button
              type="submit"
              className="button button--primary"
              disabled={
                !habiticaAvailable || busy || !userId.trim() || !token.trim()
              }
            >
              {busy ? "Connecting…" : "Connect Habitica"}
            </button>
            {onCancel && (
              <button
                type="button"
                className="button"
                disabled={busy}
                onClick={onCancel}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      ) : null}
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
