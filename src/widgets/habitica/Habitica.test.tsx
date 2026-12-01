import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { hashPassword } from "@/core/security/password";

import { habiticaWidget } from ".";
import Habitica from "./Habitica";
import HabiticaSettings from "./HabiticaSettings";
import { habiticaAccountItem, habiticaPasswordItem } from "./storage";

vi.hoisted(() => {
  vi.stubEnv("WXT_HABITICA_CREATOR_ID", "11111111-1111-4111-8111-111111111111");
});

const instance = {
  id: "hab",
  type: "habitica",
  position: "middle-centre" as const,
  order: 0,
  display: {},
};

afterEach(() => vi.unstubAllGlobals());

it("hides task content on open and restores it after unlocking a permitted tab", async () => {
  fakeBrowser.reset();
  const user = userEvent.setup();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({
        success: true,
        data: [
          { id: "todo", type: "todo", text: "Private task", completed: false },
        ],
      }),
    ),
  );
  await habiticaAccountItem.setValue({ userId: "demo", token: "demo-token" });
  await habiticaPasswordItem.setValue(await hashPassword("private", 1000));
  render(
    <Habitica
      instance={instance}
      data={{
        ...habiticaWidget.defaultData,
        hideOnOpen: true,
        showPassword: "separate",
        hiddenViews: ["daily", "habit"],
      }}
      setData={vi.fn()}
    />,
  );
  const widget = within(
    await screen.findByRole("region", { name: "Habitica tasks" }),
  );
  expect(widget.queryByText("Private task")).toBeNull();
  await user.click(widget.getByRole("button", { name: "Show tasks" }));
  const password = await widget.findByLabelText("Habitica password");
  await user.type(password, "private");
  await user.click(
    within(password.closest("form")!).getByRole("button", {
      name: "Show tasks",
    }),
  );
  expect(await widget.findByText("Private task")).toBeInTheDocument();
  expect(widget.getAllByRole("radio")).toHaveLength(1);
  expect(widget.getByRole("radio", { name: "To-Dos" })).toBeChecked();
  await user.click(widget.getByRole("button", { name: "Hide tasks" }));
  expect(widget.queryByText("Private task")).toBeNull();
});

it("asks for site access and verifies credentials before connecting", async () => {
  fakeBrowser.reset();
  const user = userEvent.setup();
  const permission = vi
    .spyOn(fakeBrowser.permissions, "request")
    .mockImplementation(async () => true);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ success: true, data: [] })),
  );
  try {
    render(
      <HabiticaSettings
        instance={instance}
        data={habiticaWidget.defaultData}
        setData={vi.fn()}
      />,
    );
    await user.type(
      await screen.findByLabelText("Habitica User ID"),
      "test-id",
    );
    await user.type(screen.getByLabelText("Habitica API token"), "test-token");
    await user.click(screen.getByRole("button", { name: "Connect Habitica" }));
    expect(
      await screen.findByText("Connected to Habitica."),
    ).toBeInTheDocument();
    expect(permission).toHaveBeenCalledWith({
      origins: ["https://habitica.com/*"],
      ...(import.meta.env.FIREFOX && {
        data_collection: ["authenticationInfo"],
      }),
    });
    expect(await habiticaAccountItem.getValue()).toEqual({
      userId: "test-id",
      token: "test-token",
    });
  } finally {
    permission.mockRestore();
  }
});

it("loads tasks, completes a Daily, and respects the allowed Habit directions", async () => {
  fakeBrowser.reset();
  const user = userEvent.setup();
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(
      Response.json({
        success: true,
        data: [
          { _id: "d1", type: "daily", text: "Stretch", completed: false },
          {
            id: "h1",
            type: "habit",
            text: "Drink water",
            up: true,
            down: false,
          },
        ],
      }),
    )
    .mockImplementation(async () => Response.json({ success: true, data: {} }));
  vi.stubGlobal("fetch", fetchMock);
  await habiticaAccountItem.setValue({
    userId: "account-id",
    token: "test-token",
  });

  render(
    <Habitica
      instance={instance}
      data={habiticaWidget.defaultData}
      setData={vi.fn()}
    />,
  );
  const widget = within(
    await screen.findByRole("region", { name: "Habitica tasks" }),
  );
  await user.click(
    await widget.findByRole("button", { name: "Complete Stretch" }),
  );
  await widget.findByRole("button", { name: "Reopen Stretch" });
  await user.click(widget.getByRole("radio", { name: "Habits" }));
  expect(
    widget.queryByRole("button", { name: "Score Drink water down" }),
  ).toBeNull();
  await user.click(
    widget.getByRole("button", { name: "Score Drink water up" }),
  );
  expect(await widget.findByText("Recorded Drink water.")).toBeInTheDocument();
  expect(
    fetchMock.mock.calls.map(([url]) => new URL(String(url)).pathname),
  ).toEqual([
    "/api/v3/tasks/user",
    "/api/v3/tasks/d1/score/up",
    "/api/v3/tasks/h1/score/up",
  ]);
  expect(fetchMock.mock.calls[0]![1]?.headers).toMatchObject({
    "X-API-User": "account-id",
    "X-API-Key": "test-token",
    "X-Client": "11111111-1111-4111-8111-111111111111-Weborg",
  });
});
