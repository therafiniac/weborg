import { useEffect, useState } from "react";

import { TextField } from "@/ui/fields";

import {
  fetchTasks,
  hasHostAccess,
  requestHostAccess,
  TodoistError,
  TOKEN_SETTINGS_URL,
} from "./api";
import type { TodoistConnection } from "./connection";
import { signInToTodoist } from "./oauth";
import { saveConnection } from "./storage";

type Status = { kind: "idle" | "busy" | "error"; message?: string };

export default function TodoistAccount({
  connection,
}: {
  connection: TodoistConnection;
}) {
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const oauth = typeof connection !== "string";
  const busy = status.kind === "busy";

  const connect = async (method: "oauth" | "token") => {
    if (busy) return;
    setStatus({ kind: "busy" });
    try {
      if (!(await requestHostAccess())) {
        throw new TodoistError(
          "auth",
          "Weborg needs permission to connect to Todoist to load tasks.",
        );
      }
      if (method === "oauth") {
        const { account, session } = await signInToTodoist();
        await saveConnection(account, session);
      } else {
        const token = draft.trim();
        await fetchTasks(token, { kind: "all" }).catch((error: unknown) => {
          if (error instanceof TodoistError && error.kind === "auth")
            throw new TodoistError(
              "auth",
              "That token was not accepted. Check it and try again.",
            );
          throw error;
        });
        await saveConnection(token);
      }
      setDraft("");
      setStatus({ kind: "idle" });
    } catch (error) {
      setStatus({
        kind: "error",
        message:
          error instanceof TodoistError
            ? error.message
            : "Could not connect to Todoist.",
      });
    }
  };

  return (
    <>
      {connection && (
        <Connected
          busy={busy}
          readOnly={oauth && !connection.canWrite}
          onDisconnect={async () => {
            setStatus({ kind: "busy" });
            try {
              await saveConnection("");
              setStatus({ kind: "idle" });
            } catch {
              setStatus({
                kind: "error",
                message: "Could not disconnect Todoist.",
              });
            }
          }}
        />
      )}
      <div className="field">
        <div>
          <button
            type="button"
            className={oauth ? "button" : "button button--primary"}
            disabled={busy}
            onClick={() => void connect("oauth")}
          >
            {oauth ? "Reconnect Todoist" : "Connect Todoist"}
          </button>
        </div>
        {!oauth && (
          <span className="hint">Sign in to Todoist and approve access.</span>
        )}
        {busy && <span role="status">Working…</span>}
        {status.kind === "error" && (
          <span className="field__error" role="alert">
            {status.message}
          </span>
        )}
      </div>
      <details
        className="integration-fallback"
        key={connection ? "connected" : "disconnected"}
      >
        <summary>Use an API token instead</summary>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (draft.trim()) void connect("token");
          }}
        >
          <TextField
            label="Todoist API token"
            type="password"
            value={draft}
            onChange={setDraft}
            hint={
              <>
                Copy it from{" "}
                <a href={TOKEN_SETTINGS_URL} target="_blank" rel="noreferrer">
                  Todoist → Settings → Integrations → Developer
                </a>
                . It stays on this device: it is not synced or included in
                backups, and is stored unencrypted, like other extension data.
              </>
            }
          />
          <div className="field">
            <button
              type="submit"
              className="button"
              disabled={!draft.trim() || busy}
            >
              Connect with API token
            </button>
          </div>
        </form>
      </details>
    </>
  );
}

function Connected({
  busy,
  readOnly,
  onDisconnect,
}: {
  busy: boolean;
  readOnly: boolean;
  onDisconnect: () => Promise<void>;
}) {
  // Firefox lets people revoke site access from the add-ons manager
  const [access, setAccess] = useState<boolean | null>(null);

  useEffect(() => {
    hasHostAccess()
      .then(setAccess)
      .catch(() => setAccess(false));
  }, []);

  return (
    <div className="field">
      <span className="hint">
        {access === false
          ? "Connected, but Weborg no longer has permission to reach Todoist."
          : readOnly
            ? "Connected to Todoist with read-only access."
            : "Connected to Todoist."}
      </span>
      <div style={{ display: "flex", gap: "0.5rem" }}>
        {access === false && (
          <button
            type="button"
            className="button button--primary"
            onClick={() => {
              requestHostAccess()
                .then(setAccess)
                .catch(() => setAccess(false));
            }}
          >
            Allow access
          </button>
        )}
        <button
          type="button"
          className="button button--danger"
          disabled={busy}
          onClick={() => void onDisconnect()}
        >
          Disconnect
        </button>
      </div>
    </div>
  );
}
