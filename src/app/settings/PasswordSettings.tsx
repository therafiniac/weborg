import { useId, useState } from "react";

import {
  hiddenContentPasswordItem,
  useHiddenContentPassword,
} from "@/core/security/hiddenContentPassword";
import {
  hashPassword,
  securityItem,
  type PasswordRecord,
  type SecuritySettings,
} from "@/core/security/password";
import { useStorageItem } from "@/core/storage/useStorageItem";
import { CheckboxField } from "@/ui/fields";
import { NewPasswordForm, PasswordPrompt } from "@/ui/PasswordFields";
import "./PasswordSettings.css";

/** What the current password must be entered for before it happens. */
type Guarded = "change" | "remove" | "unlock-off";

type Step =
  { kind: "idle" } | { kind: "verify"; then: Guarded } | { kind: "new" };

export default function PasswordSettings() {
  const id = useId();
  return (
    <div className="password-settings">
      <section aria-labelledby={`${id}-weborg`}>
        <h3 id={`${id}-weborg`}>Weborg password</h3>
        <WeborgPasswordSettings />
      </section>
      <section aria-labelledby={`${id}-content`}>
        <h3 id={`${id}-content`}>Hidden content password</h3>
        <p className="hint">
          Use one password to reveal hidden content in Todoist and Habitica.
          This password stays on this device.
        </p>
        <HiddenContentPasswordSettings />
      </section>
    </div>
  );
}

function WeborgPasswordSettings() {
  const [security, setSecurity] = useStorageItem(securityItem);
  const [step, setStep] = useState<Step>({ kind: "idle" });
  const [message, setMessage] = useState("");

  if (security === undefined) return null;
  const save = (next: SecuritySettings, done: string) =>
    setSecurity(next).then(() => {
      setStep({ kind: "idle" });
      setMessage(done);
    });

  const afterVerify = (action: Guarded) => {
    if (action === "change") return setStep({ kind: "new" });
    if (action === "remove")
      return void save(
        { password: null, requireForUnlock: false },
        "Password removed.",
      );
    void save(
      { ...security, requireForUnlock: false },
      "Unlocking no longer asks for the password.",
    );
  };

  return (
    <>
      <p className="hint">
        Set an optional password to unlock the dashboard. Passwords help keep
        content private from people glancing at your screen and stay out of
        backups.
      </p>

      {step.kind === "new" || (!security.password && step.kind === "idle") ? (
        <NewPasswordForm
          submitLabel={security.password ? "Change password" : "Set password"}
          onCancel={
            security.password ? () => setStep({ kind: "idle" }) : undefined
          }
          onSubmit={async (password) => {
            await save(
              { ...security, password: await hashPassword(password) },
              security.password ? "Password changed." : "Password set.",
            );
          }}
        />
      ) : step.kind === "verify" && security.password ? (
        <PasswordPrompt
          record={security.password}
          label="Current password"
          submitLabel="Continue"
          onSuccess={() => afterVerify(step.then)}
          onCancel={() => setStep({ kind: "idle" })}
        />
      ) : (
        security.password && (
          <>
            <CheckboxField
              label="Require password to unlock the page"
              checked={security.requireForUnlock}
              onChange={(checked) => {
                setMessage("");
                if (checked)
                  void save(
                    { ...security, requireForUnlock: true },
                    "Unlocking now asks for the password.",
                  );
                // Turning protection off needs the password, or anyone could
                else setStep({ kind: "verify", then: "unlock-off" });
              }}
            />
            <div className="password-form__actions password-form__actions--start">
              <button
                type="button"
                className="button"
                onClick={() => {
                  setMessage("");
                  setStep({ kind: "verify", then: "change" });
                }}
              >
                Change password
              </button>
              <button
                type="button"
                className="button button--danger"
                onClick={() => {
                  setMessage("");
                  setStep({ kind: "verify", then: "remove" });
                }}
              >
                Remove password
              </button>
            </div>
            <p className="hint">
              Forgot it? It cannot be recovered. Removing and adding the
              extension again clears it, along with your settings; a backup can
              restore those.
            </p>
          </>
        )
      )}

      {message && (
        <p className="hint" role="status">
          {message}
        </p>
      )}
    </>
  );
}

function HiddenContentPasswordSettings() {
  const password = useHiddenContentPassword();
  const [step, setStep] = useState<"idle" | "new" | "change" | "remove">(
    "idle",
  );
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  if (password === undefined) return null;

  const save = async (next: PasswordRecord | null, done: string) => {
    await hiddenContentPasswordItem.setValue({ password: next });
    setStep("idle");
    setMessage(done);
  };

  return (
    <>
      {step === "new" ? (
        <NewPasswordForm
          submitLabel={
            password
              ? "Change hidden content password"
              : "Set hidden content password"
          }
          onCancel={() => setStep("idle")}
          onSubmit={async (value) => {
            await save(
              await hashPassword(value),
              password
                ? "Hidden content password changed."
                : "Hidden content password set.",
            );
          }}
        />
      ) : (step === "change" || step === "remove") && password ? (
        <PasswordPrompt
          record={password}
          label="Current hidden content password"
          submitLabel={
            step === "change" ? "Continue" : "Remove hidden content password"
          }
          onCancel={() => setStep("idle")}
          onSuccess={() => {
            if (step === "change") setStep("new");
            else
              save(null, "Hidden content password removed.").catch(() =>
                setError("Could not remove the hidden content password."),
              );
          }}
        />
      ) : (
        <div className="password-form__actions password-form__actions--start">
          <button
            type="button"
            className="button"
            onClick={() => {
              setMessage("");
              setError("");
              setStep(password ? "change" : "new");
            }}
          >
            {password
              ? "Change hidden content password"
              : "Set hidden content password"}
          </button>
          {password && (
            <button
              type="button"
              className="button button--danger"
              onClick={() => {
                setMessage("");
                setError("");
                setStep("remove");
              }}
            >
              Remove hidden content password
            </button>
          )}
        </div>
      )}
      {message && (
        <p className="hint" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
