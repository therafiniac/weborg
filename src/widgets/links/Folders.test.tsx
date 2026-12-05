import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import Links from "./Links";
import type { LinksData } from "./model";
import { glassPreset } from "./style";

const instance = {
  id: "l",
  type: "links",
  position: "middle-centre" as const,
  order: 0,
  display: {},
};

const data: LinksData = {
  items: [
    { kind: "link", id: "a", url: "a.test", name: "Alpha", icon: "auto" },
    {
      kind: "folder",
      id: "f",
      name: "Work",
      icon: "briefcase",
      tabColour: "#89dceb",
      links: [
        { kind: "link", id: "b", url: "b.test", name: "Bravo", icon: "auto" },
      ],
    },
  ],
  layout: "grid",
  tabSwitch: "click",
  activeTab: null,
  showAddTile: false,
  columns: 4,
  openInNewTab: true,
  shortcuts: true,
  favicons: false,
  style: glassPreset,
};

describe("Quick Links folders", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("opens a folder popup, closes with Esc and restores focus", async () => {
    const user = userEvent.setup();
    render(<Links instance={instance} data={data} setData={() => {}} />);

    const tile = screen.getByRole("button", { name: "Work folder, 1 link" });
    expect(tile.style.getPropertyValue("--links-folder-colour")).toBe(
      "#89dceb",
    );
    await user.click(tile);
    const dialog = screen.getByRole("dialog", { name: "Work" });
    expect(within(dialog).getByRole("link", { name: "Bravo" })).toHaveAttribute(
      "href",
      "https://b.test/",
    );
    expect(
      within(dialog).getByRole("button", { name: "Close folder" }),
    ).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(tile).toHaveFocus();
  });

  it("number keys open the folder, then links inside it", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    render(<Links instance={instance} data={data} setData={() => {}} />);

    fireEvent.keyDown(document.body, { key: "2" });
    expect(screen.getByRole("dialog", { name: "Work" })).toBeInTheDocument();

    fireEvent.keyDown(document.body, { key: "1" });
    expect(open).toHaveBeenCalledWith("https://b.test/", "_blank", "noopener");
  });

  it("closes on an outside click, or when the tile is clicked again", async () => {
    const user = userEvent.setup();
    render(<Links instance={instance} data={data} setData={() => {}} />);
    await user.click(screen.getByRole("button", { name: /Work folder/ }));
    await user.click(document.body);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const tile = screen.getByRole("button", { name: /Work folder/ });
    await user.click(tile);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.click(tile);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("edits a nested link in place and requires confirmation to delete it", async () => {
    const user = userEvent.setup();
    const { prototype } = HTMLDialogElement;
    // jsdom does not implement the native modal APIs.
    Object.defineProperties(prototype, {
      showModal: {
        configurable: true,
        value(this: HTMLDialogElement) {
          this.open = true;
        },
      },
      close: {
        configurable: true,
        value(this: HTMLDialogElement) {
          this.open = false;
        },
      },
    });

    function Widget() {
      const [links, setLinks] = useState(data);
      return <Links instance={instance} data={links} setData={setLinks} />;
    }

    try {
      render(<Widget />);
      await user.click(screen.getByRole("button", { name: /Work folder/ }));
      const folder = within(screen.getByRole("dialog", { name: "Work" }));
      await user.click(folder.getByRole("button", { name: "Edit Bravo" }));

      const draft = within(screen.getByRole("dialog", { name: "Edit Bravo" }));
      await user.type(draft.getByLabelText("Name (optional)"), " draft");
      await user.click(draft.getByRole("button", { name: "Cancel" }));
      expect(screen.queryByRole("dialog", { name: "Edit Bravo" })).toBeNull();
      expect(folder.getByRole("link", { name: "Bravo" })).toBeInTheDocument();
      await user.click(folder.getByRole("button", { name: "Edit Bravo" }));

      const editor = within(screen.getByRole("dialog", { name: "Edit Bravo" }));
      const address = editor.getByLabelText("Address");
      const name = editor.getByLabelText("Name (optional)");
      await user.clear(address);
      await user.click(editor.getByRole("button", { name: "Save" }));
      expect(address).toHaveAttribute("aria-invalid", "true");
      await user.type(address, "updated.test");
      await user.clear(name);
      await user.type(name, "Updated");
      await user.click(editor.getByRole("button", { name: "Icon library" }));
      await user.click(editor.getByRole("radio", { name: "No icon" }));
      await user.click(editor.getByRole("button", { name: "Save" }));
      expect(screen.queryByRole("dialog", { name: "Edit Bravo" })).toBeNull();
      expect(folder.getByRole("link", { name: "Updated" })).toHaveAttribute(
        "href",
        "https://updated.test/",
      );

      await user.click(folder.getByRole("button", { name: "Delete Updated" }));
      const confirmation = within(
        screen.getByRole("dialog", { name: "Delete link?" }),
      );
      expect(confirmation.getByText("Updated")).toBeInTheDocument();
      await user.click(confirmation.getByRole("button", { name: "Cancel" }));
      expect(folder.getByRole("link", { name: "Updated" })).toBeInTheDocument();
      await user.click(folder.getByRole("button", { name: "Delete Updated" }));
      await user.click(
        within(screen.getByRole("dialog", { name: "Delete link?" })).getByRole(
          "button",
          { name: "Delete" },
        ),
      );
      expect(folder.queryByRole("link", { name: "Updated" })).toBeNull();
    } finally {
      Reflect.deleteProperty(prototype, "showModal");
      Reflect.deleteProperty(prototype, "close");
    }
  });

  it("hides tile actions on a locked page", async () => {
    const user = userEvent.setup();
    render(<Links instance={instance} data={data} setData={() => {}} locked />);
    expect(screen.queryByRole("button", { name: "Edit Alpha" })).toBeNull();
    await user.click(screen.getByRole("button", { name: /Work folder/ }));
    expect(screen.queryByRole("button", { name: "Delete Bravo" })).toBeNull();
  });
});
