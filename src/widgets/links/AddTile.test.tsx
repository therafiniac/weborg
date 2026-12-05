import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import Links from "./Links";
import { linksMigrations, type Folder, type LinksData } from "./model";
import { glassPreset } from "./style";
import * as uploadedIcon from "./uploadedIcon";

const instance = {
  id: "l",
  type: "links",
  position: "middle-centre" as const,
  order: 0,
  display: {},
};

const link = (id: string, name: string) =>
  ({
    kind: "link",
    id,
    url: `https://${id}.test/`,
    name,
    icon: "auto",
  }) as const;

const base: LinksData = {
  items: [
    link("a", "Alpha"),
    {
      kind: "folder",
      id: "w",
      name: "Work",
      icon: "briefcase",
      links: [link("b", "Bravo")],
    },
  ],
  layout: "grid",
  tabSwitch: "click",
  activeTab: null,
  showAddTile: true,
  columns: 6,
  openInNewTab: false,
  shortcuts: true,
  favicons: false,
  style: glassPreset,
};

const updates = vi.fn<(data: LinksData) => void>();
const latest = (): LinksData => updates.mock.lastCall?.[0] ?? base;
const work = () =>
  latest().items.find((i): i is Folder => i.kind === "folder")!;

function Harness({
  start = base,
  locked = false,
}: {
  start?: LinksData;
  locked?: boolean;
}) {
  const [data, setData] = useState(start);
  return (
    <Links
      instance={instance}
      locked={locked}
      data={data}
      setData={(next) => {
        setData(next);
        updates(next);
      }}
    />
  );
}

describe("+ tile", () => {
  beforeEach(() => {
    updates.mockClear();
  });

  it("adds links to the top level from a popover that stays open", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Add a link" }));

    const dialog = screen.getByRole("dialog", { name: "Add a link" });
    const url = within(dialog).getByLabelText("Web address");
    expect(url).toHaveFocus();
    await user.type(url, "one.test{Enter}");
    await user.type(url, "two.test{Enter}");

    expect(
      latest().items.map((i) => (i.kind === "link" ? i.url : i.id)),
    ).toEqual([
      "https://a.test/",
      "w",
      "https://one.test/",
      "https://two.test/",
    ]);
    expect(
      screen.getByRole("dialog", { name: "Add a link" }),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("hints that the + tile can also make folders", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Add a link" }));
    const dialog = screen.getByRole("dialog", { name: "Add a link" });
    expect(dialog).toHaveTextContent("choose Folder to group several links");
  });

  it("shows no folder hint inside a folder, where folders cannot go", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: /Work folder/ }));
    await user.click(
      screen.getByRole("button", { name: "Add a link to Work" }),
    );
    expect(screen.queryByText(/choose Folder/)).toBeNull();
  });

  it("adds into an open folder from its own + tile", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: /Work folder/ }));
    await user.click(
      screen.getByRole("button", { name: "Add a link to Work" }),
    );
    await user.type(screen.getByLabelText("Web address"), "docs.test{Enter}");
    expect(work().links.map((l) => l.url)).toEqual([
      "https://b.test/",
      "https://docs.test/",
    ]);
  });

  it("adds to the active tab's folder in the tabs layout", async () => {
    const user = userEvent.setup();
    render(<Harness start={{ ...base, layout: "tabs", activeTab: "w" }} />);
    await user.click(
      screen.getByRole("button", { name: "Add a link to Work" }),
    );
    await user.type(screen.getByLabelText("Web address"), "ci.test{Enter}");
    expect(work().links.map((l) => l.url)).toContain("https://ci.test/");
  });

  it("adds loose links from the Links tab", async () => {
    const user = userEvent.setup();
    render(<Harness start={{ ...base, layout: "tabs" }} />);
    await user.click(screen.getByRole("button", { name: "Add a link" }));
    await user.type(screen.getByLabelText("Web address"), "mail.test{Enter}");
    expect(latest().items.at(-1)).toMatchObject({ url: "https://mail.test/" });
  });

  it("offers a + tile even when there are no links yet", () => {
    render(<Harness start={{ ...base, items: [] }} />);
    expect(
      screen.getByRole("button", { name: "Add a link" }),
    ).toBeInTheDocument();
  });

  it("can be hidden", () => {
    render(<Harness start={{ ...base, showAddTile: false }} />);
    expect(screen.queryByRole("button", { name: /^Add a link/ })).toBeNull();
  });

  it("v3 migration enables the tile without touching other values", () => {
    expect(linksMigrations[3]!({ layout: "tabs" })).toEqual({
      showAddTile: true,
      layout: "tabs",
    });
    expect(linksMigrations[3]!({ showAddTile: false })).toEqual({
      showAddTile: false,
    });
  });
});

describe("page drag and drop", () => {
  it("makes tiles draggable unless the page is locked", () => {
    const { container, unmount } = render(<Harness />);
    expect(container.querySelectorAll(".links__drag")).toHaveLength(2);
    unmount();

    const locked = render(<Harness locked />);
    expect(locked.container.querySelectorAll(".links__drag")).toHaveLength(0);
    // Links still work normally when locked
    expect(screen.getByRole("link", { name: "Alpha" })).toBeInTheDocument();
  });

  it("hides the + tile while the page is locked", () => {
    render(<Harness locked />);
    expect(screen.queryByRole("button", { name: /^Add a link/ })).toBeNull();
  });

  it("v5 migration drops the old per-widget lock", () => {
    expect(linksMigrations[5]!({ lockLinks: true, layout: "tabs" })).toEqual({
      layout: "tabs",
    });
  });
});

describe("+ tile: new folders", () => {
  beforeEach(() => {
    updates.mockClear();
    Object.defineProperties(HTMLDialogElement.prototype, {
      showModal: {
        configurable: true,
        value(this: HTMLDialogElement) {
          this.open = true;
          this.querySelector("input")?.focus();
        },
      },
      close: {
        configurable: true,
        value(this: HTMLDialogElement) {
          this.open = false;
        },
      },
    });
  });

  afterEach(() => {
    Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
    Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
  });

  it("creates a folder from the page", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Add a link" }));
    await user.click(screen.getByRole("radio", { name: "Folder" }));
    const dialog = screen.getByRole("dialog", { name: "New folder" });
    expect(dialog).toHaveClass("links__dialog");
    const name = within(dialog).getByLabelText("Folder name");
    expect(name).toHaveFocus();
    expect(screen.getByRole("button", { name: "Create" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Icon library" }));
    await user.click(within(dialog).getByRole("radio", { name: "Book open" }));
    await user.type(name, "Reading{Enter}");
    expect(latest().items.at(-1)).toMatchObject({
      kind: "folder",
      name: "Reading",
      icon: "book-open",
      links: [],
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("does not offer folders inside a folder", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: /Work folder/ }));
    await user.click(
      screen.getByRole("button", { name: "Add a link to Work" }),
    );
    expect(screen.queryByRole("radio", { name: "Folder" })).toBeNull();
  });

  it("cancels folder creation and returns focus to the add tile", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const add = screen.getByRole("button", { name: "Add a link" });
    await user.click(add);
    await user.click(screen.getByRole("radio", { name: "Folder" }));
    const dialog = within(screen.getByRole("dialog", { name: "New folder" }));
    await user.type(dialog.getByLabelText("Folder name"), "Discard me");
    await user.click(dialog.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(updates).not.toHaveBeenCalled();
    expect(add).toHaveFocus();
  });

  it("saves an uploaded icon with a new folder and shows it on the tile", async () => {
    const png =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a1ioAAAAASUVORK5CYII=";
    const readIcon = vi
      .spyOn(uploadedIcon, "readUploadedIcon")
      .mockResolvedValue(png);
    try {
      const user = userEvent.setup();
      render(<Harness />);
      await user.click(screen.getByRole("button", { name: "Add a link" }));
      await user.click(screen.getByRole("radio", { name: "Folder" }));
      await user.type(screen.getByLabelText("Folder name"), "Studio");
      const file = new File(["sample"], "studio.png", { type: "image/png" });
      await user.upload(screen.getByLabelText("Upload icon image"), file);
      expect(readIcon).toHaveBeenCalledWith(file);
      await user.click(screen.getByRole("button", { name: "Create" }));
      expect(latest().items.at(-1)).toMatchObject({ icon: png });
      expect(
        screen
          .getByRole("button", { name: /Studio folder/ })
          .querySelector("img"),
      ).toHaveAttribute("src", png);
    } finally {
      readIcon.mockRestore();
    }
  });

  it("opens a new folder as the active tab with its chosen colour", async () => {
    const user = userEvent.setup();
    render(<Harness start={{ ...base, layout: "tabs" }} />);
    await user.click(screen.getByRole("button", { name: "Add a link" }));
    await user.click(screen.getByRole("radio", { name: "Folder" }));
    await user.type(screen.getByLabelText("Folder name"), "Fun");
    await user.click(screen.getByText("Folder colours"));
    fireEvent.input(screen.getByLabelText("Folder colour"), {
      target: { value: "#b53069" },
    });
    await user.click(screen.getByText("Advanced"));
    await user.click(
      screen.getByRole("checkbox", { name: "Tint the panel too" }),
    );
    await user.click(screen.getByRole("button", { name: "Create" }));
    const folder = latest().items.at(-1)!;
    expect(latest().activeTab).toBe(folder.id);
    expect(folder).toMatchObject({ tabColour: "#b53069", tintTabPanel: true });
    const tab = screen.getByRole("tab", { name: "Fun" });
    expect(tab).toHaveAttribute("aria-selected", "true");
    expect(tab.style.getPropertyValue("--links-tab-accent")).toBe("#b53069");
    expect(screen.getByRole("tabpanel")).toHaveClass(
      "links-tabs__panel--tinted",
    );
    await user.click(screen.getByRole("tab", { name: "Links" }));
    expect(screen.getByRole("tabpanel")).not.toHaveClass(
      "links-tabs__panel--tinted",
    );
  });
});
