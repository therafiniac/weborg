import { X } from "lucide-react";
import { useId } from "react";

import { ICON_NAMES, iconLabel, NamedIcon } from "../icons";
import "../IconPicker.css";

interface Props {
  value: string;
  onChange: (icon: string) => void;
  /** For links: "auto" and "none" are extra options. */
  includeSpecial?: boolean;
}

/** Grid of icon buttons for picking a curated icon. */
export default function IconPicker({
  value,
  onChange,
  includeSpecial = false,
}: Props) {
  const id = useId();

  const options = [
    ...(includeSpecial
      ? [
          { name: "auto", label: "Automatic" },
          { name: "none", label: "No icon" },
        ]
      : []),
    ...ICON_NAMES.map((name) => ({ name, label: iconLabel(name) })),
  ];

  return (
    <div>
      <span id={id}>Icon</span>
      <div className="icon-picker" role="radiogroup" aria-labelledby={id}>
        {options.map((option) => (
          <label
            key={option.name}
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
              onChange={() => onChange(option.name)}
            />
            {option.name === "auto" ? (
              <span className="icon-picker__special" aria-hidden>
                A
              </span>
            ) : option.name === "none" ? (
              <X size={16} aria-hidden />
            ) : (
              <NamedIcon name={option.name} size={18} />
            )}
          </label>
        ))}
      </div>
    </div>
  );
}
