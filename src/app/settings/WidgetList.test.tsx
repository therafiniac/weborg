import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { storage } from "wxt/utils/storage";

import { carouselHistoryItem } from "@/core/layout/carouselHistory";
import { POSITIONS } from "@/core/layout/positions";
import { hiddenContentPasswordItem } from "@/core/security/hiddenContentPassword";
import { defaultSettings, settingsItem } from "@/core/storage/settings";
import { widgetDataKey } from "@/core/widgets/data";
import App from "@/entrypoints/newtab/App";
import { habiticaAccountItem } from "@/widgets/habitica/storage";
import { tokenItem } from "@/widgets/todoist/storage";

async function openSettings(section = "Widgets") {
  const user = userEvent.setup();
  render(<App />);
  await user.click(
    await screen.findByRole("button", { name: "Open settings" }),
  );
  await user.click(screen.getByRole("tab", { name: section }));
  return user;
}

describe("Widget management", () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("opens and closes the settings panel with Esc", async () => {
    const user = await openSettings();
    expect(
      screen.getByRole("dialog", { name: "Settings" }),
    ).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open settings" })).toHaveFocus();
  });

  it("adds a widget and saves it", async () => {
    const user = await openSettings();
    await user.click(screen.getByRole("button", { name: /add widget/i }));
    await waitFor(async () =>
      expect((await settingsItem.getValue()).widgets).toHaveLength(5),
    );
  });

  it("edits widget settings live on the page", async () => {
    const user = await openSettings();
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Greeting" }));
    await user.type(
      await within(dialog).findByLabelText("Your name (optional)"),
      "Rafi",
    );
    expect(
      await screen.findByText(/^Good (morning|afternoon|evening|night), Rafi$/),
    ).toBeInTheDocument();
  });

  it("cycles widgets in a position and preserves a hidden search draft", async () => {
    const user = await openSettings();
    const search = await screen.findByRole("searchbox");
    await user.type(search, "draft search");
    await user.click(screen.getByRole("tab", { name: "Position layout" }));
    await user.click(screen.getByRole("button", { name: "Centre carousel" }));
    await waitFor(async () =>
      expect((await settingsItem.getValue()).carouselPositions).toEqual([
        "middle-centre",
      ]),
    );
    await user.keyboard("{Escape}");

    const position = screen.getByRole("region", {
      name: "Widgets: middle centre",
    });
    const carousel = within(position);
    const controls = carousel.getByRole("group", { name: "Widget navigation" });
    const navigation = within(controls);
    expect(controls.textContent).toBe("");
    expect(
      navigation.getByRole("button", { name: /Show Clock/ }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(carousel.queryByRole("searchbox")).toBeNull();
    await user.click(
      navigation.getByRole("button", { name: /Show Quick Links/ }),
    );
    await user.click(navigation.getByRole("button", { name: /Show Search/ }));
    expect(carousel.getByRole("searchbox")).toHaveValue("draft search");
    await user.click(navigation.getByRole("button", { name: /Show Clock/ }));
    expect(carousel.queryByRole("searchbox")).toBeNull();
  });

  it("preserves each integration's reveal state and remembers the Habitica view", async () => {
    const user = userEvent.setup();
    const position = "middle-centre";
    const widgets = ["todoist", "habitica"].map(
      (type, order) =>
        ({
          id: type,
          type,
          position,
          order,
          display: {},
        }) as const,
    );
    await settingsItem.setValue({
      ...defaultSettings,
      widgets,
      carouselPositions: [position],
    });
    await Promise.all([
      tokenItem.setValue("test-token"),
      hiddenContentPasswordItem.setValue({ password: null }),
      habiticaAccountItem.setValue({ userId: "demo", token: "demo-token" }),
      storage.setItem(widgetDataKey("todoist"), { hideOnOpen: true }),
      storage.setItem(widgetDataKey("habitica"), { hideOnOpen: true }),
    ]);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string) =>
        Response.json(
          new URL(input).hostname === "habitica.com"
            ? {
                success: true,
                data: [
                  { id: "daily", type: "daily", text: "Habitica content" },
                ],
              }
            : { results: [] },
        ),
      ),
    );
    const select = async (name: string) =>
      user.click(
        await screen.findByRole("button", {
          name: new RegExp(`Show ${name} `),
        }),
      );
    const { unmount } = render(<App />);
    await user.click(await screen.findByRole("button", { name: "Show tasks" }));
    await screen.findByRole("button", { name: "Hide tasks" });
    await select("Habitica");
    await screen.findByRole("button", { name: "Show Habitica content" });
    await select("Todoist");
    await screen.findByRole("button", { name: "Hide tasks" });

    await user.click(screen.getByRole("button", { name: "Hide tasks" }));
    await select("Habitica");
    await user.click(
      await screen.findByRole("button", { name: "Show Habitica content" }),
    );
    await user.click(await screen.findByRole("radio", { name: "Habits" }));
    await waitFor(async () =>
      expect(await storage.getItem(widgetDataKey("habitica"))).toMatchObject({
        lastView: "habit",
      }),
    );
    await select("Todoist");
    await screen.findByRole("button", { name: "Show tasks" });
    await select("Habitica");
    await screen.findByRole("button", { name: "Hide Habitica content" });
    expect(screen.getByRole("radio", { name: "Habits" })).toBeChecked();
    await user.click(screen.getByRole("button", { name: "Hide widgets" }));
    await user.click(screen.getByRole("button", { name: "Show widgets" }));
    await screen.findByRole("button", { name: "Hide Habitica content" });

    unmount();
    render(<App />);
    await screen.findByRole("button", { name: "Show tasks" });
    await select("Habitica");
    await user.click(
      await screen.findByRole("button", { name: "Show Habitica content" }),
    );
    expect(await screen.findByRole("radio", { name: "Habits" })).toBeChecked();

    await user.click(screen.getByRole("button", { name: "Open settings" }));
    await user.click(screen.getByRole("tab", { name: "Widgets" }));
    await user.click(screen.getByRole("button", { name: "Habitica" }));
    await user.click(screen.getByRole("checkbox", { name: "Habits" }));
    expect(screen.getByRole("radio", { name: "Dailies" })).toBeChecked();
  });

  it("opens each carousel on its configured widget in a new tab", async () => {
    const user = userEvent.setup();
    await settingsItem.setValue({
      ...defaultSettings,
      widgets: defaultSettings.widgets.map((widget) =>
        widget.type === "greeting" || widget.type === "links"
          ? { ...widget, position: "top-left" }
          : widget,
      ),
      carouselPositions: ["top-left", "middle-centre"],
    });
    const { unmount } = render(<App />);
    await user.click(
      await screen.findByRole("button", { name: "Open settings" }),
    );
    await user.click(screen.getByRole("tab", { name: "Widgets" }));
    await user.click(screen.getByRole("tab", { name: "Position layout" }));
    await user.click(screen.getByText("Carousel startup"));
    expect(screen.getByLabelText("Centre opens with")).toHaveValue("first");
    await user.selectOptions(
      screen.getByLabelText("Top left opens with"),
      "last",
    );
    await user.keyboard("{Escape}");
    await user.click(
      screen.getByRole("button", { name: /^Show Quick Links / }),
    );
    await user.click(screen.getByRole("button", { name: /^Show Search / }));
    await waitFor(async () =>
      expect(await carouselHistoryItem.getValue()).toEqual({
        "top-left": "default-links",
        "middle-centre": "default-search",
      }),
    );
    unmount();

    render(<App />);
    expect(
      await screen.findByRole("button", { name: /^Show Quick Links / }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: /^Show Clock / }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("shows Habitica credentials inside the widget settings", async () => {
    const user = await openSettings();
    const settings = within(screen.getByRole("dialog", { name: "Settings" }));
    await user.selectOptions(
      settings.getByLabelText("Widget to add"),
      "habitica",
    );
    await user.click(settings.getByRole("button", { name: "Add widget" }));
    await user.click(settings.getByRole("button", { name: "Habitica" }));

    expect(await settings.findByLabelText("Habitica User ID")).toBeVisible();
    expect(settings.getByLabelText("Habitica API token")).toHaveAttribute(
      "type",
      "password",
    );
  });

  it("toggles carousels together or separately and adds widgets without a position picker", async () => {
    const user = await openSettings();
    await user.click(screen.getByRole("tab", { name: "Position layout" }));
    const all = screen.getByRole("button", {
      name: "Carousel in all positions",
    });
    await user.click(all);
    await waitFor(async () =>
      expect((await settingsItem.getValue()).carouselPositions).toEqual(
        POSITIONS,
      ),
    );
    expect(all).toHaveAttribute("aria-pressed", "true");
    await user.click(
      screen.getByRole("button", { name: "Bottom left carousel" }),
    );
    expect(all).toHaveAttribute("aria-pressed", "mixed");
    await user.click(all);
    await user.click(all);
    expect(all).toHaveAttribute("aria-pressed", "false");
    await user.click(all);
    await user.click(screen.getByRole("tab", { name: "Your widgets" }));
    const add = screen.getByRole("button", { name: "Add widget" });
    expect(screen.queryByLabelText("Add at position")).toBeNull();
    await user.click(add);
    await user.click(add);
    await waitFor(async () =>
      expect((await settingsItem.getValue()).widgets.at(-1)?.position).toBe(
        "top-left",
      ),
    );
  });

  it("sizes clock parts independently and reveals the seconds control when enabled", async () => {
    const user = await openSettings();
    await user.click(screen.getByRole("button", { name: "Clock" }));
    const hour = await screen.findByRole("slider", { name: /^Hour size/ });
    await act(async () => {
      fireEvent.change(hour, {
        target: { value: "140" },
      });
    });
    await act(async () => {
      fireEvent.change(screen.getByRole("slider", { name: /^Month size/ }), {
        target: { value: "80" },
      });
    });
    const sizeOf = (part: string) =>
      document.querySelector<HTMLElement>(`[data-clock-part="${part}"]`)?.style
        .fontSize;
    expect(sizeOf("hour")).toBe("140%");
    expect(sizeOf("minute")).toBe("100%");
    expect(sizeOf("month")).toBe("80%");
    expect(screen.queryByRole("slider", { name: /^Second size/ })).toBeNull();
    await user.click(screen.getByRole("checkbox", { name: "Show seconds" }));
    expect(
      screen.getByRole("slider", { name: /^Second size/ }),
    ).toBeInTheDocument();
  });

  it("removes a widget after confirmation", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const user = await openSettings();
    await user.click(screen.getByRole("button", { name: "Remove Greeting" }));
    await waitFor(async () =>
      expect((await settingsItem.getValue()).widgets).toHaveLength(3),
    );
    expect(screen.queryByText(/^Good /)).not.toBeInTheDocument();
  });
});
