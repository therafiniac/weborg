import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import Links from "./Links";
import type { LinksData } from "./model";
import { glassPreset } from "./style";
import { LOOSE_TAB_ID } from "./tabs";

const instance = {
  id: "l",
  type: "links",
  position: "middle-centre" as const,
  order: 0,
  display: {},
};

const link = (id: string, name: string) =>
  ({ kind: "link", id, url: `${id}.test`, name, icon: "auto" }) as const;

const data: LinksData = {
  items: [
    link("a", "Alpha"),
    {
      kind: "folder",
      id: "w",
      name: "Work",
      icon: "briefcase",
      links: [link("b", "Bravo"), link("c", "Charlie")],
    },
    { kind: "folder", id: "e", name: "Empty", icon: "folder", links: [] },
  ],
  layout: "tabs",
  tabSwitch: "click",
  activeTab: null,
  showAddTile: false,
  columns: 6,
  openInNewTab: true,
  shortcuts: true,
  favicons: false,
  style: glassPreset,
};

describe("Quick Links tabs layout", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("shows loose links in a first Links tab, then folders", () => {
    render(<Links instance={instance} data={data} setData={() => {}} />);
    const tabs = within(screen.getByRole("tablist")).getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "Links1",
      "Work2",
      "Empty0",
    ]);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(
      within(screen.getByRole("tabpanel")).getByRole("link", { name: "Alpha" }),
    ).toBeInTheDocument();
  });

  it("switches and remembers the tab on click", async () => {
    const setData = vi.fn();
    const user = userEvent.setup();
    render(<Links instance={instance} data={data} setData={setData} />);
    await user.click(screen.getByRole("tab", { name: /Work/ }));
    expect(setData).toHaveBeenCalledWith({ ...data, activeTab: "w" });
  });

  it("uses the lined grid by default and preserves the cards layout option", () => {
    vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(
      function (this: HTMLElement) {
        return this.querySelector('a[aria-label="Charlie"]') ? 144 : 0;
      },
    );
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(128);
    const start = { ...data, activeTab: "w" };
    const { rerender } = render(
      <Links instance={instance} data={start} setData={() => {}} />,
    );
    const grid = within(screen.getByRole("tabpanel")).getByRole("navigation");
    expect(grid).toHaveClass("links-tabs__grid--lined");
    expect(
      within(grid).getByRole("link", { name: "Bravo" }).parentElement,
    ).toHaveClass("links-tabs__cell");
    expect(grid.style.getPropertyValue("--links-grid-rules")).toContain(
      "136px 0 / 1px 100% no-repeat",
    );

    rerender(
      <Links
        instance={instance}
        data={{ ...start, style: { ...start.style, panelLayout: "cards" } }}
        setData={() => {}}
      />,
    );
    expect(grid).not.toHaveClass("links-tabs__grid--lined");
    expect(grid.style.getPropertyValue("--links-grid-rules")).toBe("");
    expect(
      within(grid).getByRole("link", { name: "Bravo" }).parentElement,
    ).not.toHaveClass("links-tabs__cell");
  });

  it("rounds the first row's outer corner when subsequent tabs wrap", () => {
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(
      function (this: HTMLElement) {
        return this.querySelector('[role="tab"]')?.getAttribute("title") ===
          "Empty"
          ? 40
          : 0;
      },
    );
    render(<Links instance={instance} data={data} setData={() => {}} />);

    const corner = screen
      .getByRole("tablist")
      .querySelector("[data-first-row-end]");
    expect(corner).toContainElement(screen.getByRole("tab", { name: "Work" }));
  });

  it("restores the saved tab and opens its links with number keys", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    render(
      <Links
        instance={instance}
        data={{ ...data, activeTab: "w" }}
        setData={() => {}}
      />,
    );
    expect(screen.getByRole("tab", { name: /Work/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    fireEvent.keyDown(document.body, { key: "2" });
    expect(open).toHaveBeenCalledWith("https://c.test/", "_blank", "noopener");
  });

  it("moves between tabs with arrow keys", async () => {
    const setData = vi.fn();
    const user = userEvent.setup();
    render(<Links instance={instance} data={data} setData={setData} />);
    screen.getByRole("tab", { name: /Links/ }).focus();
    await user.keyboard("{ArrowLeft}");
    expect(setData).toHaveBeenLastCalledWith({ ...data, activeTab: "e" });
    expect(screen.getByRole("tab", { name: /Empty/ })).toHaveFocus();
  });

  it("switches on hover after a short delay when enabled", () => {
    vi.useFakeTimers();
    const setData = vi.fn();
    render(
      <Links
        instance={instance}
        data={{ ...data, tabSwitch: "hover" }}
        setData={setData}
      />,
    );
    fireEvent.pointerEnter(screen.getByRole("tab", { name: /Work/ }));
    expect(setData).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(200));
    expect(setData).toHaveBeenCalledWith({
      ...data,
      tabSwitch: "hover",
      activeTab: "w",
    });
  });

  it("does not switch on hover in click mode", () => {
    vi.useFakeTimers();
    const setData = vi.fn();
    render(<Links instance={instance} data={data} setData={setData} />);
    fireEvent.pointerEnter(screen.getByRole("tab", { name: /Work/ }));
    act(() => vi.advanceTimersByTime(500));
    expect(setData).not.toHaveBeenCalled();
  });

  it("explains empty folders", () => {
    render(
      <Links
        instance={instance}
        data={{ ...data, activeTab: "e" }}
        setData={() => {}}
      />,
    );
    expect(screen.getByText(/Empty is empty/)).toBeInTheDocument();
  });

  it("hides the Links tab when every link is in a folder", () => {
    render(
      <Links
        instance={instance}
        data={{ ...data, items: data.items.slice(1) }}
        setData={() => {}}
      />,
    );
    expect(screen.queryByRole("tab", { name: /^Links/ })).toBeNull();
    expect(LOOSE_TAB_ID).toBe("loose-links");
  });
});
