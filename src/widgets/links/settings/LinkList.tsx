import { ChevronDown, ChevronRight, Pencil } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";

import Menu, { type MenuItem } from "@/ui/Menu";
import { SelectField, TextField } from "@/ui/fields";

import { isIconName, NamedIcon } from "../icons";
import type { Folder, Link } from "../model";
import { isUploadedIcon } from "../uploadedIcon";
import { hostname, linkLabel, normalizeUrl } from "../url";
import FolderTabColourField from "./FolderTabColourField";
import IconPicker from "./IconPicker";

function RowIcon({ link }: { link: Link }) {
  if (isIconName(link.icon) || isUploadedIcon(link.icon))
    return (
      <span className="link-row__icon">
        <NamedIcon name={link.icon} size={14} />
      </span>
    );
  return (
    <span className="link-row__icon link-row__icon--letter" aria-hidden>
      {linkLabel(link).charAt(0).toUpperCase()}
    </span>
  );
}

/** Props that make a row draggable (set by the sortable wrapper). */
export interface DragProps {
  /** Callback ref for the row element. */
  bindRow?: (element: HTMLElement | null) => void;
  style?: CSSProperties;
  handle?: ReactNode;
  depth?: 0 | 1;
  dropTarget?: boolean;
  dragging?: boolean;
  /** Insertion line while another item is dragged over this one. */
  indicator?: "before" | "after";
}

function rowClass(
  base: string,
  editing: boolean,
  depth?: 0 | 1,
  dropTarget?: boolean,
  dragging?: boolean,
  indicator?: "before" | "after",
) {
  return [
    base,
    editing && "link-row--editing",
    depth === 1 && "link-row--nested",
    dropTarget && "link-row--drop-target",
    dragging && "link-row--dragging",
    indicator && `link-row--drop-${indicator}`,
  ]
    .filter(Boolean)
    .join(" ");
}

interface LinkRowProps extends DragProps {
  link: Link;
  editing: boolean;
  menu: MenuItem[];
  folderOptions: { value: string; label: string }[];
  folderId: string | null;
  onEdit: () => void;
  onDone: () => void;
  onChange: (patch: Partial<Omit<Link, "kind" | "id">>) => void;
  onMoveToFolder: (folderId: string | null) => void;
}

export function LinkRow({
  link,
  editing,
  menu,
  folderOptions,
  folderId,
  onEdit,
  onDone,
  onChange,
  onMoveToFolder,
  bindRow,
  style,
  handle,
  depth,
  dropTarget,
  dragging,
  indicator,
}: LinkRowProps) {
  const label = linkLabel(link);
  const invalid = normalizeUrl(link.url) === null;
  const [uploading, setUploading] = useState(false);

  return (
    <li
      ref={bindRow}
      style={style}
      className={rowClass(
        "link-row",
        editing,
        depth,
        dropTarget,
        dragging,
        indicator,
      )}
    >
      <div className="link-row__main">
        {handle}
        <RowIcon link={link} />
        <span className="link-row__text">
          <span className="link-row__name">{label}</span>
          <span className={invalid ? "field__error" : "link-row__domain"}>
            {invalid ? "Invalid address" : hostname(link.url)}
          </span>
        </span>
        <button
          type="button"
          className="icon-button"
          aria-label={`Edit ${label}`}
          aria-expanded={editing}
          disabled={editing && uploading}
          onClick={() => {
            setUploading(false);
            if (editing) onDone();
            else onEdit();
          }}
        >
          <Pencil size={15} aria-hidden />
        </button>
        <Menu label={`More actions for ${label}`} items={menu} />
      </div>
      {editing && (
        <div className="link-row__editor">
          <TextField
            label="Address"
            type="url"
            value={link.url}
            invalid={invalid}
            hint={invalid ? "Enter a web address like example.com" : undefined}
            onChange={(url) => onChange({ url })}
          />
          <TextField
            label="Name (optional)"
            value={link.name}
            placeholder={hostname(link.url)}
            onChange={(name) => onChange({ name })}
          />
          <IconPicker
            value={link.icon}
            includeSpecial
            onBusyChange={setUploading}
            onChange={(icon) => onChange({ icon })}
          />
          {folderOptions.length > 1 && (
            <SelectField
              label="Folder"
              value={folderId ?? ""}
              options={folderOptions}
              onChange={(target) => onMoveToFolder(target || null)}
            />
          )}
          <button
            type="button"
            className="button button--primary"
            disabled={uploading}
            onClick={onDone}
          >
            Done
          </button>
        </div>
      )}
    </li>
  );
}

interface FolderRowProps extends DragProps {
  folder: Folder;
  editing: boolean;
  collapsed: boolean;
  menu: MenuItem[];
  onToggleCollapsed: () => void;
  onEdit: () => void;
  onDone: () => void;
  onChange: (
    patch: Partial<
      Pick<Folder, "name" | "icon" | "tabColour" | "tintTabPanel">
    >,
  ) => void;
}

export function FolderRow({
  folder,
  editing,
  collapsed,
  menu,
  onToggleCollapsed,
  onEdit,
  onDone,
  onChange,
  bindRow,
  style,
  handle,
  depth,
  dropTarget,
  dragging,
  indicator,
}: FolderRowProps) {
  const label = folder.name || "Folder";
  const count = folder.links.length;
  const [uploading, setUploading] = useState(false);
  return (
    <li
      ref={bindRow}
      style={style}
      className={rowClass(
        "link-row link-row--folder",
        editing,
        depth,
        dropTarget,
        dragging,
        indicator,
      )}
    >
      <div className="link-row__main">
        {handle}
        <button
          type="button"
          className="link-row__toggle"
          aria-expanded={!collapsed}
          aria-label={`${label} folder, ${count} ${count === 1 ? "link" : "links"}`}
          onClick={onToggleCollapsed}
        >
          {collapsed ? (
            <ChevronRight size={16} aria-hidden />
          ) : (
            <ChevronDown size={16} aria-hidden />
          )}
          <span className="link-row__icon">
            <NamedIcon name={folder.icon} size={14} />
          </span>
          <span className="link-row__name">{label}</span>
          <span className="link-row__count" aria-hidden>
            {count}
          </span>
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label={`Edit folder ${label}`}
          aria-expanded={editing}
          disabled={editing && uploading}
          onClick={() => {
            setUploading(false);
            if (editing) onDone();
            else onEdit();
          }}
        >
          <Pencil size={15} aria-hidden />
        </button>
        <Menu label={`More actions for folder ${label}`} items={menu} />
      </div>
      {editing && (
        <div className="link-row__editor">
          <TextField
            label="Folder name"
            value={folder.name}
            onChange={(name) => onChange({ name })}
          />
          <FolderTabColourField
            value={folder.tabColour}
            onChange={(tabColour) => onChange({ tabColour })}
            tintPanel={folder.tintTabPanel === true}
            onTintPanelChange={(tintTabPanel) => onChange({ tintTabPanel })}
          />
          <IconPicker
            value={folder.icon}
            onBusyChange={setUploading}
            onChange={(icon) => onChange({ icon })}
          />
          <button
            type="button"
            className="button button--primary"
            disabled={uploading}
            onClick={onDone}
          >
            Done
          </button>
        </div>
      )}
    </li>
  );
}
