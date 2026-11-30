import { useEffect, useState } from "react";

import type { TodoistConnection } from "./connection";
import { useStorageItem } from "@/core/storage/useStorageItem";
import type { WidgetSettingsProps } from "@/core/widgets/types";
import { CheckboxField, RangeField, SelectField, TextField } from "@/ui/fields";

import type { TodoistData } from ".";
import {
  fetchTasks,
  hasHostAccess,
  requestHostAccess,
  TodoistError,
  TOKEN_SETTINGS_URL,
} from "./api";
import { ShowPasswordSettings } from "./privacy";
import { signInToTodoist } from "./oauth";
import { useLabels, useProjects } from "./useProjects";
import { viewChoices } from "./ViewMenu";
import { decodeView, encodeView, viewName } from "./views";
import { saveConnection, tokenItem } from "./storage";

type Status = { kind: "idle" | "busy" | "error"; message?: string };

export default function TodoistSettings({
  data,
  setData,
}: WidgetSettingsProps<TodoistData>) {
  const [token] = useStorageItem(tokenItem);

  return (
    <>
      {token !== undefined && <AccountSettings connection={token} />}
      {token && <ViewFields token={token} data={data} setData={setData} />}
      <TextField
        label="Default date for new tasks"
        value={data.defaultDue}
        placeholder="No date"
        hint="Used when you add a task without a date, like “today”. Leave empty to add undated tasks to their project."
        onChange={(defaultDue) => setData({ ...data, defaultDue })}
      />
      <CheckboxField
        label="Hide tasks when a new tab opens"
        checked={data.hideOnOpen}
        onChange={(hideOnOpen) => setData({ ...data, hideOnOpen })}
      />
      <ShowPasswordSettings data={data} setData={setData} />
      <RangeField
        label="Tasks shown"
        min={3}
        max={30}
        value={data.maxTasks}
        onChange={(maxTasks) => setData({ ...data, maxTasks })}
      />
      <RangeField
        label="Width"
        unit="px"
        min={240}
        max={640}
        step={20}
        value={data.width}
        onChange={(width) => setData({ ...data, width })}
      />
    </>
  );
}

function AccountSettings({ connection }: { connection: TodoistConnection }) {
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
      {!connection && (
        <details className="integration-fallback">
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
      )}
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

/** Which view the widget lists, its title, and the custom filter. */
function ViewFields({
  token,
  data,
  setData,
}: {
  token: TodoistConnection;
  data: TodoistData;
  setData: (data: TodoistData) => void;
}) {
  const projects = useProjects(token);
  const labels = useLabels(token);
  const choices = viewChoices(data.view, projects, labels)
    .filter((choice) => choice.view.kind !== "filter")
    .map((choice) => ({
      value: encodeView(choice.view),
      label:
        choice.view.kind === "project"
          ? `Project: ${choice.label}`
          : choice.view.kind === "label"
            ? `Label: ${choice.label}`
            : choice.label,
    }));
  const options = [...choices, { value: "filter", label: "Custom filter" }];
  const value = encodeView(data.view);

  return (
    <>
      <SelectField
        label="View"
        // A project or label not loaded yet still shows as selected
        value={value}
        options={
          options.some((option) => option.value === value)
            ? options
            : [...options, { value, label: viewName(data.view, projects) }]
        }
        onChange={(next) =>
          setData({
            ...data,
            view: decodeView(
              next,
              data.view.kind === "filter" ? data.view.query : "",
            ),
          })
        }
      />
      {data.view.kind === "filter" && (
        <TextField
          label="Filter"
          value={data.view.query}
          placeholder="#Work & !@waiting"
          hint="A Todoist filter query. Leave empty for all tasks."
          onChange={(query) =>
            setData({ ...data, view: { kind: "filter", query } })
          }
        />
      )}
      <TextField
        label="Title"
        value={data.title}
        placeholder={viewName(data.view, projects)}
        hint="Leave empty to use the view's name."
        onChange={(title) => setData({ ...data, title })}
      />
    </>
  );
}
