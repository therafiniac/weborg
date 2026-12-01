import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeBrowser } from "wxt/testing/fake-browser";

import { settingsItem } from "@/core/storage/settings";
import App from "@/entrypoints/newtab/App";

async function openSettings(section: string) {
  const user = userEvent.setup();
  render(<App />);
  await user.click(
    await screen.findByRole("button", { name: "Open settings" }),
  );
  await user.click(screen.getByRole("tab", { name: section }));
  return user;
}

describe("Appearance", () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it("applies the global font to the dashboard and saves it", async () => {
    const user = await openSettings("Appearance");
    const section = screen.getByRole("tabpanel");
    await user.selectOptions(within(section).getByLabelText("Font"), "serif");

    const dashboard = document.querySelector<HTMLElement>(".dashboard")!;
    expect(dashboard.style.getPropertyValue("--dashboard-font")).toContain(
      "Georgia",
    );
    await waitFor(async () =>
      expect((await settingsItem.getValue()).appearance.fontFamily).toBe(
        "serif",
      ),
    );
  });

  it("overrides one widget's text and hover colours and resets them", async () => {
    const user = await openSettings("Widgets");
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Greeting" }));
    await user.click(within(dialog).getByText(/^Style/));

    // jsdom cannot drive the native colour picker; set the value directly
    fireEvent.change(within(dialog).getByLabelText("Text colour"), {
      target: { value: "#ff0000" },
    });
    fireEvent.change(within(dialog).getByLabelText("Hover text colour"), {
      target: { value: "#00ff00" },
    });

    const widget = document.querySelector<HTMLElement>(
      '[data-widget-type="greeting"]',
    )!;
    await waitFor(() =>
      expect(widget.style.getPropertyValue("--widget-colour")).toBe("#ff0000"),
    );
    expect(widget.style.getPropertyValue("--widget-hover-colour")).toBe(
      "#00ff00",
    );

    await user.click(
      within(dialog).getByRole("button", { name: "Reset hover text colour" }),
    );
    expect(widget.style.getPropertyValue("--widget-hover-colour")).toBe("");
    expect(widget.style.getPropertyValue("--widget-colour")).toBe("#ff0000");
    await user.click(
      within(dialog).getByRole("button", { name: "Reset widget style" }),
    );
    await waitFor(() =>
      expect(widget.style.getPropertyValue("--widget-colour")).toBe(""),
    );
  });

  it("sets a page-wide hover colour and clears it when appearance is reset", async () => {
    const user = await openSettings("Appearance");
    const section = within(screen.getByRole("tabpanel"));
    const root = document.documentElement;

    fireEvent.change(section.getByLabelText("Hover text colour"), {
      target: { value: "#ff88aa" },
    });
    expect(root.style.getPropertyValue("--dashboard-hover-colour")).toBe(
      "#ff88aa",
    );
    await waitFor(async () =>
      expect((await settingsItem.getValue()).appearance.textHoverColour).toBe(
        "#ff88aa",
      ),
    );
    await user.click(section.getByRole("button", { name: "Reset appearance" }));
    expect(root.style.getPropertyValue("--dashboard-hover-colour")).toBe("");
    expect(
      (await settingsItem.getValue()).appearance.textHoverColour,
    ).toBeUndefined();
  });
});
