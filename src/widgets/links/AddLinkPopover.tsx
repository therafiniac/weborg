import { useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

import SegmentedControl from "@/ui/SegmentedControl";

import { newFolder, type Folder, type Link } from "./model";
import QuickAddForm from "./settings/QuickAddForm";
import { TileEditor } from "./TileActions";
import { useAnchoredPopover } from "./useAnchoredPopover";

interface Props {
  anchor: HTMLElement | null;
  /** Where new links go; null = top level. */
  folderId: string | null;
  title: string;
  style: CSSProperties;
  onAdd: (link: Link, folderId: string | null) => void;
  /** Offer "Folder" as well as "Link" (not inside folders: no nesting). */
  onAddFolder?: (folder: Folder) => void;
  onClose: () => void;
}

/**
 * Small form attached to the "+" tile: add links (stays open for more) or,
 * at the top level, create a folder.
 */
export default function AddLinkPopover({
  anchor,
  folderId,
  title,
  style,
  onAdd,
  onAddFolder,
  onClose,
}: Props) {
  const [draftFolder, setDraftFolder] = useState<Folder | null>(null);
  const { popoverRef, bodyRef, focusRef } = useAnchoredPopover<
    HTMLDivElement,
    HTMLInputElement
  >({ anchor: draftFolder ? null : anchor, onClose });

  if (draftFolder && onAddFolder)
    return (
      <TileEditor
        item={draftFolder}
        title="New folder"
        create
        onSave={({ name, icon, tabColour, tintTabPanel }) =>
          onAddFolder({ ...draftFolder, name, icon, tabColour, tintTabPanel })
        }
        onClose={() => {
          onClose();
          anchor?.focus();
        }}
      />
    );

  return createPortal(
    <div
      ref={popoverRef}
      className="folder-popup add-popover"
      role="dialog"
      aria-label={title}
      style={{ ...style, visibility: "hidden" }}
    >
      <span className="folder-popup__arrow" aria-hidden />
      <div ref={bodyRef} className="add-popover__body">
        {onAddFolder && (
          <SegmentedControl<"link" | "folder">
            label="What to add"
            value="link"
            options={[
              { value: "link", label: "Link" },
              { value: "folder", label: "Folder" },
            ]}
            onChange={(value) => {
              if (value === "folder") setDraftFolder(newFolder(""));
            }}
          />
        )}
        {onAddFolder && (
          <p className="add-popover__hint">
            Tip: choose Folder to group several links under one tile.
          </p>
        )}
        <QuickAddForm
          title={title}
          folderId={folderId}
          urlRef={focusRef}
          autoFocus={Boolean(onAddFolder)}
          onAdd={onAdd}
        />
      </div>
    </div>,
    document.body,
  );
}
