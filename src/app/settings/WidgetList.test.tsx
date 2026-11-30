import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeBrowser } from "wxt/testing/fake-browser";

import { POSITIONS } from "@/core/layout/positions";
import { settingsItem } from "@/core/storage/settings";
import App from "@/entrypoints/newtab/App";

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
    await user.click(screen.getByText("Position layout"));
    await user.selectOptions(screen.getByLabelText("Show widgets"), "carousel");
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
    const navigation = within(
      carousel.getByRole("group", { name: "Widget navigation" }),
    );
    expect(navigation.getByRole("status")).toHaveTextContent("Clock");
    expect(carousel.queryByRole("searchbox")).toBeNull();
    await user.click(carousel.getByRole("button", { name: "Previous widget" }));
    expect(navigation.getByRole("status")).toHaveTextContent("Quick Links");
    await user.click(carousel.getByRole("button", { name: "Previous widget" }));
    expect(carousel.getByRole("searchbox")).toHaveValue("draft search");
    await user.click(carousel.getByRole("button", { name: "Next widget" }));
    expect(carousel.queryByRole("searchbox")).toBeNull();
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

  it("sets all positions to carousel and lets the user add to a different spot when one fills", async () => {
    const user = await openSettings();
    await user.click(screen.getByText("Position layout"));
    await user.click(
      screen.getByRole("button", { name: "Use carousel in all positions" }),
    );
    await waitFor(async () =>
      expect((await settingsItem.getValue()).carouselPositions).toEqual(
        POSITIONS,
      ),
    );
    const add = screen.getByRole("button", { name: "Add widget" });
    await user.click(add);
    expect(add).toBeDisabled();
    expect(
      screen.getByRole("option", { name: "Centre (carousel full)" }),
    ).toBeDisabled();
    await user.selectOptions(
      screen.getByLabelText("Add at position"),
      "bottom-left",
    );
    await user.click(add);
    await waitFor(async () =>
      expect((await settingsItem.getValue()).widgets.at(-1)?.position).toBe(
        "bottom-left",
      ),
    );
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
