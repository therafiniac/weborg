import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import { NamedIcon } from "./icons";
import LinkTile from "./LinkTile";
import AddLinkPopover from "./AddLinkPopover";
import AddLinkTile from "./AddLinkTile";
import type { Folder, Link, LinksData } from "./model";
import type { LinksPanelLayout } from "./style";
import { activeTabOf, buildTabs, LOOSE_TAB_ID, tabIndexForKey } from "./tabs";
import TileActions, { type TileChanges } from "./TileActions";
import { DraggableTile, DroppableTab } from "./TileDnd";
import { useNumberShortcuts } from "./useNumberShortcuts";

const HOVER_DELAY_MS = 150;

interface Props {
  data: LinksData;
  setData: (data: LinksData) => void;
  /** Tile classes for the grid inside the panel. */
  className: string;
  style: CSSProperties;
  panelLayout: LinksPanelLayout;
  onOpenLink: (index: number, links: LinksData["items"]) => void;
  onAddLink: (link: Link, folderId: string | null) => void;
  onAddFolder: (folder: Folder) => void;
  /** Show the "+" tile (setting on and page not locked). */
  canAdd: boolean;
  changes?: TileChanges;
}

/** Folders as tabs; the active tab's links fill the panel below. */
export default function LinksTabs({
  data,
  setData,
  className,
  style,
  panelLayout,
  onOpenLink,
  onAddLink,
  onAddFolder,
  canAdd,
  changes,
}: Props) {
  const baseId = useId();
  const tabListRef = useRef<HTMLDivElement>(null);
  const panelGridRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const [addAnchor, setAddAnchor] = useState<HTMLElement | null>(null);
  const addTileRef = useRef<HTMLButtonElement>(null);
  const tabs = buildTabs(data.items);
  const active = activeTabOf(tabs, data.activeTab);
  const activeLinks = active?.links;
  const editable = changes !== undefined;
  const lined = panelLayout === "lined";

  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  useLayoutEffect(() => {
    const grid = panelGridRef.current;
    if (!grid || !lined) return;
    const stop = observeCells(grid, (cells) => {
      grid.style.setProperty("--links-grid-rules", gridRules(cells));
    });
    return () => {
      stop();
      grid.style.removeProperty("--links-grid-rules");
    };
  }, [activeLinks, canAdd, lined, style]);

  useLayoutEffect(() => {
    const list = tabListRef.current;
    if (!list) return;
    let rowEnd: HTMLElement | undefined;

    // Mark the outer corner after wrapping without clipping the edit controls.
    const stop = observeCells(list, (cells) => {
      const firstTop = cells[0]?.offsetTop;
      const nextRow = cells.findIndex((cell) => cell.offsetTop !== firstTop);
      const end = cells[(nextRow === -1 ? cells.length : nextRow) - 1];
      if (end === rowEnd) return;
      rowEnd?.removeAttribute("data-first-row-end");
      end?.setAttribute("data-first-row-end", "");
      rowEnd = end;
    });
    return () => {
      stop();
      rowEnd?.removeAttribute("data-first-row-end");
    };
  }, [data.items, editable, style]);

  useNumberShortcuts(data.shortcuts, (index) => {
    if (active) onOpenLink(index, active.links);
  });

  const select = (id: string) => {
    if (id !== active?.id) setData({ ...data, activeTab: id });
  };

  const addTile = (label: string) =>
    canAdd && (
      <AddLinkTile
        ref={addTileRef}
        label={label}
        expanded={addAnchor !== null}
        onClick={() => setAddAnchor(addAnchor ? null : addTileRef.current)}
      />
    );
  const insideCell = (tile: ReactNode) =>
    lined ? <div className="links-tabs__cell">{tile}</div> : tile;
  const addPopover = (folderId: string | null, title: string) =>
    addAnchor && (
      <AddLinkPopover
        anchor={addAnchor}
        folderId={folderId}
        title={title}
        style={style}
        onAdd={onAddLink}
        onAddFolder={onAddFolder}
        onClose={() => setAddAnchor(null)}
      />
    );

  if (tabs.length === 0 || !active)
    return canAdd ? (
      <div className={className} style={style}>
        {addTile("Add a link")}
        {addPopover(null, "Add a link")}
      </div>
    ) : (
      <p className="links__empty">Add links in settings.</p>
    );

  // Links in the "Links" tab live at the top level
  const targetFolder = active.id === LOOSE_TAB_ID ? null : active.id;
  const addLabel =
    targetFolder === null ? "Add a link" : `Add a link to ${active.name}`;
  const tileCount = active.links.length + (canAdd ? 1 : 0);
  const columns = Math.max(1, Math.min(data.columns, tileCount));
  const panelId = `${baseId}-panel`;
  const tabId = (id: string) => `${baseId}-tab-${id}`;
  const plain = className.includes("links--plain");
  const panelColour = active.tintPanel ? active.colour : undefined;

  return (
    <div
      className={`links-tabs ${plain ? "links-tabs--plain" : ""}`}
      style={style}
    >
      <div
        ref={tabListRef}
        className="links-tabs__list"
        role="tablist"
        aria-label="Link folders"
      >
        {tabs.map((tab, index) => {
          const folder = editable
            ? data.items.find(
                (item) => item.kind === "folder" && item.id === tab.id,
              )
            : undefined;
          return (
            <DroppableTab key={tab.id} tabId={tab.id}>
              {(dropOver) => (
                <div className="links__tile" role="presentation">
                  <button
                    ref={(element) => {
                      tabRefs.current[index] = element;
                    }}
                    id={tabId(tab.id)}
                    type="button"
                    role="tab"
                    className={`links-tabs__tab${tab.colour ? " links-tabs__tab--coloured" : ""}${dropOver ? " links-tabs__tab--drop" : ""}`}
                    style={
                      tab.colour
                        ? ({
                            "--links-tab-accent": tab.colour,
                          } as CSSProperties)
                        : undefined
                    }
                    aria-selected={tab.id === active.id}
                    aria-controls={panelId}
                    title={tab.name}
                    tabIndex={tab.id === active.id ? 0 : -1}
                    onClick={() => select(tab.id)}
                    onPointerEnter={() => {
                      if (data.tabSwitch !== "hover") return;
                      clearTimeout(hoverTimer.current);
                      hoverTimer.current = setTimeout(
                        () => select(tab.id),
                        HOVER_DELAY_MS,
                      );
                    }}
                    onPointerLeave={() => clearTimeout(hoverTimer.current)}
                    onKeyDown={(event) => {
                      const next = tabIndexForKey(
                        event.key,
                        index,
                        tabs.length,
                      );
                      if (next === null) return;
                      event.preventDefault();
                      select(tabs[next]!.id);
                      tabRefs.current[next]?.focus();
                    }}
                  >
                    <span className="links__icon">
                      <NamedIcon name={tab.icon} />
                    </span>
                    <span className="links-tabs__name">{tab.name}</span>
                    <span className="links-tabs__count" aria-hidden>
                      {tab.links.length}
                    </span>
                  </button>
                  {changes && folder && (
                    <TileActions item={folder} changes={changes} />
                  )}
                </div>
              )}
            </DroppableTab>
          );
        })}
      </div>

      <div
        id={panelId}
        className={`links-tabs__panel${panelColour ? " links-tabs__panel--tinted" : ""}`}
        style={
          panelColour
            ? ({ "--links-panel-colour": panelColour } as CSSProperties)
            : undefined
        }
        role="tabpanel"
        aria-labelledby={tabId(active.id)}
        tabIndex={0}
      >
        {tileCount === 0 ? (
          <p className="links-tabs__empty">
            {active.name} is empty. Add links to it in settings.
          </p>
        ) : (
          <nav
            ref={panelGridRef}
            key={active.id}
            className={`${className} links-tabs__grid${lined ? " links-tabs__grid--lined" : ""}`}
            aria-label={active.name}
            style={{ "--links-columns": String(columns) } as CSSProperties}
          >
            {active.links.map((link, index) => (
              <DraggableTile key={link.id} id={link.id} isFolder={false}>
                {insideCell(
                  <LinkTile
                    link={link}
                    number={data.shortcuts && index < 9 ? index + 1 : undefined}
                    openInNewTab={data.openInNewTab}
                    favicons={data.favicons}
                  />,
                )}
                {changes && <TileActions item={link} changes={changes} />}
              </DraggableTile>
            ))}
            {canAdd && insideCell(addTile(addLabel))}
          </nav>
        )}
        {addPopover(targetFolder, addLabel)}
      </div>
    </div>
  );
}

function observeCells(
  grid: HTMLElement,
  update: (cells: HTMLElement[]) => void,
): () => void {
  const cells = Array.from(grid.children) as HTMLElement[];
  const measure = () => update(cells);
  measure();
  if (typeof ResizeObserver === "undefined") return () => {};
  const observer = new ResizeObserver(measure);
  observer.observe(grid);
  cells.forEach((cell) => observer.observe(cell));
  return () => observer.disconnect();
}

function gridRules(cells: HTMLElement[]): string {
  const rows = cells.filter(
    (cell, index) => cell.offsetTop !== cells[index - 1]?.offsetTop,
  );
  const columns = cells
    .filter((cell) => cell.offsetTop === rows[0]?.offsetTop)
    .sort((left, right) => left.offsetLeft - right.offsetLeft);
  const colour = "linear-gradient(var(--links-border), var(--links-border))";
  const horizontal = rows.slice(1).map((row, index) => {
    const above = rows[index]!;
    const y = (above.offsetTop + above.offsetHeight + row.offsetTop) / 2;
    return `${colour} 0 ${y}px / 100% 1px no-repeat`;
  });
  const vertical = columns.slice(1).map((column, index) => {
    const before = columns[index]!;
    const x = (before.offsetLeft + before.offsetWidth + column.offsetLeft) / 2;
    return `${colour} ${x}px 0 / 1px 100% no-repeat`;
  });
  return [...horizontal, ...vertical].join(", ") || "none";
}
