import { useState } from "react";
import type { WxtStorageItem } from "wxt/utils/storage";

import {
  hashPassword,
  securityItem,
  type PasswordRecord,
} from "@/core/security/password";
import { useStorageItem } from "@/core/storage/useStorageItem";
import { SelectField } from "@/ui/fields";
import { NewPasswordForm, PasswordPrompt } from "@/ui/PasswordFields";

export type ShowPassword = "none" | "weborg" | "separate";

export type TaskPasswordItem = WxtStorageItem<
  PasswordRecord | null,
  Record<string, unknown>
>;

/**
 * The password that showing hidden tasks needs: a record, null for none,
 * or undefined while storage is still loading (callers must wait, or a
 * protected list could show for a moment).
 */
export function useShowPassword(
  mode: ShowPassword,
  item: TaskPasswordItem,
): PasswordRecord | null | undefined {
  const [security] = useStorageItem(securityItem);
  const [own] = useStorageItem(item);
  if (mode === "weborg")
    return security === undefined ? undefined : security.password;
  if (mode === "separate") return own;
  return null;
}

type Pending =
  { kind: "mode"; mode: ShowPassword } | { kind: "change-own" } | null;

/** Settings for which password guards hidden tasks. */
export function TaskPasswordSettings({
  mode,
  service,
  item,
  onChange,
}: {
  mode: ShowPassword;
  service: string;
  item: TaskPasswordItem;
  onChange: (mode: ShowPassword) => void;
}) {
  const current = useShowPassword(mode, item);
  const [security] = useStorageItem(securityItem);
  const [own, setOwn] = useStorageItem(item);
  // A change waiting for the current password
  const [pending, setPending] = useState<Pending>(null);
  const [settingOwn, setSettingOwn] = useState(false);

  const apply = (next: Exclude<Pending, null>) => {
    setPending(null);
    if (next.kind === "change-own") setSettingOwn(true);
    else onChange(next.mode);
  };

  /** Loosening or replacing protection needs the password in force now. */
  const guarded = (next: Exclude<Pending, null>) => {
    if (current) setPending(next);
    else if (current === null) apply(next);
  };

  if (pending && current)
    return (
      <PasswordPrompt
        record={current}
        label={
          mode === "weborg" ? "Weborg password" : `Current ${service} password`
        }
        submitLabel="Continue"
        onSuccess={() => apply(pending)}
        onCancel={() => setPending(null)}
      />
    );

  if (settingOwn || (mode === "separate" && own === null))
    return (
      <>
        <p className="hint">
          Choose the password for showing hidden tasks. You will need to
          remember it as well as the Weborg password, if you set one.
        </p>
        <NewPasswordForm
          submitLabel={
            own ? `Change ${service} password` : `Set ${service} password`
          }
          onCancel={() => {
            setSettingOwn(false);
            // Backing out of a separate password that was never set
            if (!own) onChange("none");
          }}
          onSubmit={async (password) => {
            await setOwn(await hashPassword(password));
            setSettingOwn(false);
          }}
        />
      </>
    );

  return (
    <>
      <SelectField
        label="Password to show hidden tasks"
        value={mode}
        options={
          [
            { value: "none", label: "No password" },
            { value: "weborg", label: "The Weborg password" },
            { value: "separate", label: `A separate ${service} password` },
          ] as const
        }
        onChange={(next) => {
          if (next !== mode) guarded({ kind: "mode", mode: next });
        }}
      />
      {mode === "weborg" && security?.password === null && (
        <p className="hint">
          No Weborg password is set yet, so tasks show without one. Set it in
          Settings → Password.
        </p>
      )}
      {mode === "separate" && own && (
        <div className="password-form__actions password-form__actions--start">
          <button
            type="button"
            className="button"
            onClick={() => guarded({ kind: "change-own" })}
          >
            Change {service} password
          </button>
        </div>
      )}
    </>
  );
}
