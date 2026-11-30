import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import "./TileDelete.css";

interface Props {
  /** What is being deleted, e.g. "GitHub" or the folder "Work". */
  label: string;
  /** Longer description for the confirm hint, e.g. "and its 4 links". */
  detail?: string;
  onConfirm: () => void;
}

export default function TileDelete({ label, detail, onConfirm }: Props) {
  const [armed, setArmed] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!armed) return;
    const disarm = () => setArmed(false);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") disarm();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!buttonRef.current?.contains(event.target as Node)) disarm();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    const timer = setTimeout(disarm, 5000);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      clearTimeout(timer);
    };
  }, [armed]);

  return (
    <button
      ref={buttonRef}
      type="button"
      className={`links__action links__delete${armed ? " links__delete--armed" : ""}`}
      aria-label={
        armed
          ? `Confirm deleting ${label}${detail ? ` ${detail}` : ""}`
          : `Delete ${label}`
      }
      title={armed ? "Click again to delete" : `Delete ${label}`}
      onBlur={() => setArmed(false)}
      onClick={(event) => {
        // Never open the link or the folder behind the button
        event.preventDefault();
        event.stopPropagation();
        if (armed) onConfirm();
        else setArmed(true);
      }}
    >
      {armed ? (
        <span className="links__delete-text">Delete?</span>
      ) : (
        <X size={16} aria-hidden />
      )}
    </button>
  );
}
