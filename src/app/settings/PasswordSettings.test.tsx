import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { storage } from "wxt/utils/storage";

import { hiddenContentPasswordItem } from "@/core/security/hiddenContentPassword";
import {
  hashPassword,
  securityItem,
  verifyPassword,
} from "@/core/security/password";
import { defaultSettings, settingsItem } from "@/core/storage/settings";
import { widgetDataKey } from "@/core/widgets/data";
import App from "@/entrypoints/newtab/App";

import PasswordSettings from "./PasswordSettings";

const withPassword = async (requireForUnlock = false) =>
  securityItem.setValue({
    password: await hashPassword("letmein", 1000),
    requireForUnlock,
  });

describe("Password settings", () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it("sets a password after it is repeated correctly", async () => {
    const user = userEvent.setup();
    render(<PasswordSettings />);
    await user.type(await screen.findByLabelText("New password"), "abcd");
    await user.type(screen.getByLabelText("Repeat the password"), "abce");
    await user.click(screen.getByRole("button", { name: "Set password" }));
    expect(screen.getByRole("alert")).toHaveTextContent("do not match");

    await user.clear(screen.getByLabelText("Repeat the password"));
    await user.type(screen.getByLabelText("Repeat the password"), "abcd");
    await user.click(screen.getByRole("button", { name: "Set password" }));

    expect(await screen.findByText("Password set.")).toBeInTheDocument();
    const { password } = await securityItem.getValue();
    expect(password && (await verifyPassword(password, "abcd"))).toBe(true);
  });

  it("rejects passwords that are too short", async () => {
    const user = userEvent.setup();
    render(<PasswordSettings />);
    await user.type(await screen.findByLabelText("New password"), "abc");
    await user.type(screen.getByLabelText("Repeat the password"), "abc");
    await user.click(screen.getByRole("button", { name: "Set password" }));
    expect(screen.getByRole("alert")).toHaveTextContent("at least 4");
    expect((await securityItem.getValue()).password).toBeNull();
  });

  it("needs the password to stop asking for it on unlock", async () => {
    const user = userEvent.setup();
    await withPassword(true);
    render(<PasswordSettings />);

    await user.click(
      await screen.findByRole("checkbox", {
        name: "Require password to unlock the page",
      }),
    );
    const current = screen.getByLabelText("Current password");
    await user.type(current, "nope{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Wrong password.",
    );
    expect((await securityItem.getValue()).requireForUnlock).toBe(true);

    await user.type(
      screen.getByLabelText("Current password"),
      "letmein{Enter}",
    );
    await waitFor(async () =>
      expect((await securityItem.getValue()).requireForUnlock).toBe(false),
    );
  });

  it("removes the password only with the current one", async () => {
    const user = userEvent.setup();
    await withPassword(true);
    render(<PasswordSettings />);
    await user.click(
      await screen.findByRole("button", { name: "Remove password" }),
    );
    await user.type(
      screen.getByLabelText("Current password"),
      "letmein{Enter}",
    );

    expect(await screen.findByText("Password removed.")).toBeInTheDocument();
    expect(await securityItem.getValue()).toEqual({
      password: null,
      requireForUnlock: false,
    });
  });

  it("sets, changes, and removes the shared password independently of the page lock", async () => {
    const user = userEvent.setup();
    await withPassword(true);
    const weborg = await securityItem.getValue();
    render(<PasswordSettings />);
    const section = within(
      screen.getByRole("region", {
        name: "Hidden content password",
      }),
    );

    await user.click(
      await section.findByRole("button", {
        name: "Set hidden content password",
      }),
    );
    await user.type(section.getByLabelText("New password"), "shared");
    await user.type(section.getByLabelText("Repeat the password"), "shared");
    await user.click(
      section.getByRole("button", { name: "Set hidden content password" }),
    );
    await section.findByText("Hidden content password set.");

    await user.click(
      section.getByRole("button", { name: "Change hidden content password" }),
    );
    await user.type(
      section.getByLabelText("Current hidden content password"),
      "shared{Enter}",
    );
    await user.type(await section.findByLabelText("New password"), "updated");
    await user.type(section.getByLabelText("Repeat the password"), "updated");
    await user.click(
      section.getByRole("button", { name: "Change hidden content password" }),
    );
    await section.findByText("Hidden content password changed.");
    const saved = await hiddenContentPasswordItem.getValue();
    expect(
      saved?.password && (await verifyPassword(saved.password, "updated")),
    ).toBe(true);

    await user.click(
      section.getByRole("button", { name: "Remove hidden content password" }),
    );
    await user.type(
      section.getByLabelText("Current hidden content password"),
      "letmein{Enter}",
    );
    expect(await section.findByRole("alert")).toHaveTextContent(
      "Wrong password.",
    );
    expect(await hiddenContentPasswordItem.getValue()).toEqual(saved);
    await user.type(
      section.getByLabelText("Current hidden content password"),
      "updated{Enter}",
    );
    await section.findByText("Hidden content password removed.");
    expect(await hiddenContentPasswordItem.getValue()).toEqual({
      password: null,
    });
    expect(await securityItem.getValue()).toEqual(weborg);
  });

  it("keeps an existing task password across the upgrade and does not restore it after removal", async () => {
    const user = userEvent.setup();
    const widget = {
      id: "todo",
      type: "todoist",
      position: "middle-centre" as const,
      order: 0,
      display: {},
    };
    const password = await hashPassword("existing", 1000);
    await settingsItem.setValue({ ...defaultSettings, widgets: [widget] });
    await storage.setItem(widgetDataKey(widget.id), {
      showPassword: "separate",
    });
    await storage.setItem("local:todoist-password", password);
    const { unmount } = render(<PasswordSettings />);

    await user.click(
      await screen.findByRole("button", {
        name: "Remove hidden content password",
      }),
    );
    expect(await hiddenContentPasswordItem.getValue()).toEqual({ password });
    await user.type(
      screen.getByLabelText("Current hidden content password"),
      "existing{Enter}",
    );
    await screen.findByText("Hidden content password removed.");
    unmount();
    render(<PasswordSettings />);
    await screen.findByRole("button", { name: "Set hidden content password" });
    expect(await hiddenContentPasswordItem.getValue()).toEqual({
      password: null,
    });
  });
});

describe("Unlocking with a password", () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it("asks for the password before unlocking the page", async () => {
    const user = userEvent.setup();
    await withPassword(true);
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Lock page" }));

    await user.click(screen.getByRole("button", { name: "Unlock page" }));
    await user.type(
      await screen.findByLabelText("Password to unlock"),
      "wrong{Enter}",
    );
    expect(await screen.findByText("Wrong password.")).toBeInTheDocument();
    expect((await settingsItem.getValue()).ui.locked).toBe(true);

    await user.type(
      screen.getByLabelText("Password to unlock"),
      "letmein{Enter}",
    );
    await waitFor(async () =>
      expect((await settingsItem.getValue()).ui.locked).toBe(false),
    );
    expect(screen.queryByLabelText("Password to unlock")).toBeNull();
  });

  it("locking never asks, and no password means no prompt", async () => {
    const user = userEvent.setup();
    await withPassword(false);
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Lock page" }));
    await user.click(screen.getByRole("button", { name: "Unlock page" }));
    expect(screen.queryByLabelText("Password to unlock")).toBeNull();
    await waitFor(async () =>
      expect((await settingsItem.getValue()).ui.locked).toBe(false),
    );
  });
});

describe("Showing a typed password", () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it("offers a show button in settings that starts hidden", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<PasswordSettings />);
    const field = await screen.findByLabelText("New password");
    expect(field).toHaveAttribute("type", "password");

    const [show] = screen.getAllByRole("button", { name: "Show password" });
    await user.click(show!);
    expect(field).toHaveAttribute("type", "text");

    // Never remembered: it is hidden again next time
    unmount();
    render(<PasswordSettings />);
    expect(await screen.findByLabelText("New password")).toHaveAttribute(
      "type",
      "password",
    );
  });

  it("has no show button on the page's unlock prompt", async () => {
    const user = userEvent.setup();
    await withPassword(true);
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Lock page" }));
    await user.click(screen.getByRole("button", { name: "Unlock page" }));
    await screen.findByLabelText("Password to unlock");
    expect(screen.queryByRole("button", { name: "Show password" })).toBeNull();
  });
});
