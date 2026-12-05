import { Pencil, Trash2 } from "lucide-react";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

import { TextField } from "@/ui/fields";

import type { Item } from "./model";
import FolderTabColourField from "./settings/FolderTabColourField";
import IconPicker from "./settings/IconPicker";
import { hostname, linkLabel, normalizeUrl } from "./url";
import "./TileActions.css";

type TilePatch = {
  name: string;
  icon: string;
  url?: string;
  tabColour?: string;
  tintTabPanel?: boolean;
};

export interface TileChanges {
  update: (id: string, patch: TilePatch) => void;
  remove: (id: string) => void;
}

export default function TileActions({
  item,
  changes,
}: {
  item: Item;
  changes: TileChanges;
}) {
  const [action, setAction] = useState<"edit" | "delete" | null>(null);
  const name = item.kind === "link" ? linkLabel(item) : item.name || "Folder";
  const label = item.kind === "link" ? name : `folder ${name}`;
  const close = () => setAction(null);

  return (
    <>
      <div
        className="links__actions"
        onPointerDown={(event) => event.stopPropagation()}
      >
        <button
          className="links__action"
          type="button"
          title={`Edit ${label}`}
          aria-label={`Edit ${label}`}
          aria-haspopup="dialog"
          onClick={() => setAction("edit")}
        >
          <Pencil size={14} aria-hidden />
        </button>
        <button
          className="links__action links__action--delete"
          type="button"
          title={`Delete ${label}`}
          aria-label={`Delete ${label}`}
          aria-haspopup="dialog"
          onClick={() => setAction("delete")}
        >
          <Trash2 size={14} aria-hidden />
        </button>
      </div>
      {action === "edit" && (
        <TileEditor
          item={item}
          title={`Edit ${label}`}
          onSave={(patch) => changes.update(item.id, patch)}
          onClose={close}
        />
      )}
      {action === "delete" && (
        <TileDialog
          title={item.kind === "link" ? "Delete link?" : "Delete folder?"}
          confirmLabel="Delete"
          onClose={close}
          onConfirm={(dismiss) => {
            dismiss();
            changes.remove(item.id);
          }}
          danger
        >
          <p className="links__dialog-message">
            Remove <strong>{name}</strong> from Quick Links?
            {item.kind === "folder" && item.links.length > 0 && (
              <>
                {" "}
                {item.links.length === 1
                  ? "The link in this folder will also be deleted."
                  : `All ${item.links.length} links in this folder will also be deleted.`}
              </>
            )}
          </p>
        </TileDialog>
      )}
    </>
  );
}

export function TileEditor({
  item,
  title,
  create = false,
  onSave,
  onClose,
}: {
  item: Item;
  title: string;
  create?: boolean;
  onSave: (patch: TilePatch) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(item.name);
  const [icon, setIcon] = useState(item.icon);
  const [uploading, setUploading] = useState(false);
  const [url, setUrl] = useState(item.kind === "link" ? item.url : "");
  const [tabColour, setTabColour] = useState(
    item.kind === "folder" ? item.tabColour : undefined,
  );
  const [tintTabPanel, setTintTabPanel] = useState(
    item.kind === "folder" && item.tintTabPanel === true,
  );
  const [submitted, setSubmitted] = useState(false);
  const link = item.kind === "link";
  const address = link ? normalizeUrl(url) : null;
  const invalid = submitted && link && !address;
  const confirmDisabled = uploading || (create && !name.trim());

  return (
    <TileDialog
      title={title}
      confirmLabel={create ? "Create" : "Save"}
      confirmDisabled={confirmDisabled}
      onClose={onClose}
      onConfirm={(dismiss) => {
        setSubmitted(true);
        if (confirmDisabled || (link && !address)) return;
        dismiss();
        onSave({
          name: name.trim(),
          icon,
          ...(address ? { url: address } : { tabColour, tintTabPanel }),
        });
      }}
    >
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
      {!link && (
        <FolderTabColourField
          value={tabColour}
          onChange={setTabColour}
          tintPanel={tintTabPanel}
          onTintPanelChange={setTintTabPanel}
        />
      )}
      <IconPicker
        value={icon}
        onChange={setIcon}
        includeSpecial={link}
        onBusyChange={setUploading}
      />
    </TileDialog>
  );
}

function TileDialog({
  title,
  confirmLabel,
  onConfirm,
  onClose,
  danger = false,
  confirmDisabled = false,
  children,
}: {
  title: string;
  confirmLabel: string;
  onConfirm: (dismiss: () => void) => void;
  onClose: () => void;
  danger?: boolean;
  confirmDisabled?: boolean;
  children: ReactNode;
}) {
  const titleId = useId();
  const bodyId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const dismiss = () => {
    dialogRef.current?.close();
    onClose();
  };

  // Keep the modal outside the tile's hover visibility and transform styles.
  return createPortal(
    <dialog
      ref={dialogRef}
      className={`links__dialog${danger ? " links__dialog--delete" : ""}`}
      aria-labelledby={titleId}
      aria-describedby={danger ? bodyId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onPointerDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onConfirm(dismiss);
        }}
      >
        <h2 id={titleId}>{title}</h2>
        <div id={bodyId} className="links__dialog-body">
          {children}
        </div>
        <footer className="links__dialog-buttons">
          <button type="button" className="button" onClick={dismiss}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={confirmDisabled}
            className={`button ${danger ? "links__dialog-confirm-delete" : "button--primary"}`}
          >
            {confirmLabel}
          </button>
        </footer>
      </form>
    </dialog>,
    document.body,
  );
}
