import { Pencil } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";

import { TextField } from "@/ui/fields";

import type { Item } from "./model";
import IconPicker from "./settings/IconPicker";
import TileDelete from "./TileDelete";
import { hostname, linkLabel, normalizeUrl } from "./url";

export interface TileChanges {
  update: (
    id: string,
    patch: { name: string; icon: string; url?: string },
  ) => void;
  remove: (id: string) => void;
}

export default function TileActions({
  item,
  changes,
}: {
  item: Item;
  changes: TileChanges;
}) {
  const [editing, setEditing] = useState(false);
  const label =
    item.kind === "link" ? linkLabel(item) : `folder ${item.name || "Folder"}`;
  const count = item.kind === "folder" ? item.links.length : 0;

  return (
    <div
      className="links__actions"
      onPointerDown={(event) => event.stopPropagation()}
    >
      <button
        className="links__action links__edit"
        type="button"
        title={`Edit ${label}`}
        aria-label={`Edit ${label}`}
        aria-haspopup="dialog"
        onClick={() => setEditing(true)}
      >
        <Pencil size={14} aria-hidden />
      </button>
      <TileDelete
        label={label}
        detail={
          count
            ? `and its ${count} ${count === 1 ? "link" : "links"}`
            : undefined
        }
        onConfirm={() => changes.remove(item.id)}
      />
      {editing && (
        <TileEditor
          item={item}
          title={`Edit ${label}`}
          onSave={(patch) => changes.update(item.id, patch)}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  );
}

function TileEditor({
  item,
  title,
  onSave,
  onClose,
}: {
  item: Item;
  title: string;
  onSave: (patch: { name: string; icon: string; url?: string }) => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(item.name);
  const [icon, setIcon] = useState(item.icon);
  const [url, setUrl] = useState(item.kind === "link" ? item.url : "");
  const [submitted, setSubmitted] = useState(false);
  const link = item.kind === "link";
  const address = link ? normalizeUrl(url) : null;
  const invalid = submitted && link && !address;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog?.open) dialog?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="links__editor"
      aria-labelledby={titleId}
      onClose={onClose}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
          if (link && !address) return;
          onSave({
            name: name.trim(),
            icon,
            ...(address ? { url: address } : {}),
          });
          dialogRef.current?.close();
        }}
      >
        <h2 id={titleId}>{title}</h2>
        {link && (
          <TextField
            label="Address"
            value={url}
            onChange={setUrl}
            invalid={invalid}
            hint={invalid ? "Enter a web address like example.com" : undefined}
          />
        )}
        <TextField
          label={link ? "Name (optional)" : "Folder name"}
          value={name}
          onChange={setName}
          placeholder={link ? hostname(url) : "Folder"}
        />
        <IconPicker value={icon} onChange={setIcon} includeSpecial={link} />
        <div className="links__editor-buttons">
          <button
            type="button"
            className="button"
            onClick={() => dialogRef.current?.close()}
          >
            Cancel
          </button>
          <button type="submit" className="button button--primary">
            Save
          </button>
        </div>
      </form>
    </dialog>
  );
}
