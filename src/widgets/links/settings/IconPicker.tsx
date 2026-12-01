import { ChevronDown, Upload, X } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";

import { ICON_NAMES, iconLabel, NamedIcon } from "../icons";
import {
  ICON_IMAGE_TYPES,
  isUploadedIcon,
  readUploadedIcon,
} from "../uploadedIcon";
import "../IconPicker.css";

interface Props {
  value: string;
  onChange: (icon: string) => void;
  /** For links: "auto" and "none" are extra options. */
  includeSpecial?: boolean;
  onBusyChange?: (busy: boolean) => void;
  onLibraryToggle?: (open: boolean) => void;
}

function IconPreview({ name }: { name: string }) {
  if (name === "auto")
    return (
      <span className="icon-picker__special" aria-hidden>
        A
      </span>
    );
  if (name === "none") return <X size={16} aria-hidden />;
  return <NamedIcon name={name} size={18} />;
}

export default function IconPicker({
  value,
  onChange,
  includeSpecial = false,
  onBusyChange,
  onLibraryToggle,
}: Props) {
  const id = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const latestChange = useRef<typeof onChange | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useLayoutEffect(() => {
    latestChange.current = onChange;
    return () => {
      latestChange.current = undefined;
    };
  }, [onChange]);

  const upload = async (file: File) => {
    setError("");
    setBusy(true);
    onBusyChange?.(true);
    try {
      const icon = await readUploadedIcon(file);
      latestChange.current?.(icon);
    } catch (cause) {
      if (latestChange.current)
        setError(
          cause instanceof Error ? cause.message : "Could not read the icon.",
        );
    } finally {
      if (latestChange.current) {
        setBusy(false);
        onBusyChange?.(false);
      }
    }
  };

  const uploaded = isUploadedIcon(value);
  const options = [
    ...(uploaded ? [{ name: value, label: "Custom icon" }] : []),
    ...(includeSpecial
      ? [
          { name: "auto", label: "Automatic" },
          { name: "none", label: "No icon" },
        ]
      : []),
    ...ICON_NAMES.map((name) => ({ name, label: iconLabel(name) })),
  ];

  return (
    <div className="icon-picker">
      <div className="icon-picker__controls">
        <button
          type="button"
          className="button icon-picker__library"
          aria-expanded={open}
          aria-controls={open ? `${id}-library` : undefined}
          onClick={() => {
            setOpen(!open);
            onLibraryToggle?.(!open);
          }}
        >
          <IconPreview name={value} />
          Icon library
          <ChevronDown size={14} aria-hidden />
        </button>
        {open && (
          <div
            id={`${id}-library`}
            className="icon-picker__grid"
            role="radiogroup"
            aria-label="Icon"
          >
            {options.map((option) => (
              <label
                key={option.label}
                className={`icon-picker__option${value === option.name ? " icon-picker__option--active" : ""}`}
                title={option.label}
              >
                <input
                  className="visually-hidden"
                  type="radio"
                  name={id}
                  value={option.name}
                  checked={value === option.name}
                  aria-label={option.label}
                  disabled={busy}
                  onChange={() => {
                    setError("");
                    onChange(option.name);
                  }}
                />
                <IconPreview name={option.name} />
              </label>
            ))}
          </div>
        )}
        <button
          type="button"
          className="button icon-picker__upload"
          disabled={busy}
          onClick={() => fileInput.current?.click()}
        >
          <Upload size={15} aria-hidden />
          {busy ? "Processing icon…" : "Upload icon"}
        </button>
        <input
          ref={fileInput}
          type="file"
          aria-label="Upload icon image"
          accept={ICON_IMAGE_TYPES.join(",")}
          hidden
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) void upload(file);
          }}
        />
      </div>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
