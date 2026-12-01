import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { hiddenContentPasswordItem } from "@/core/security/hiddenContentPassword";
import { hashPassword } from "@/core/security/password";

import { habiticaWidget } from ".";
import Habitica from "./Habitica";
import HabiticaSettings from "./HabiticaSettings";
import { habiticaAccountItem, habiticaCountsItem } from "./storage";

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
  let respond!: (response: Response) => void;
  const response = new Promise<Response>((resolve) => {
    respond = resolve;
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(() => response),
  );
  await habiticaAccountItem.setValue({ userId: "demo", token: "demo-token" });
  await hiddenContentPasswordItem.setValue({
    password: await hashPassword("private", 1000),
  });
  render(
    <Habitica
      instance={instance}
      data={{
        ...habiticaWidget.defaultData,
        hideOnOpen: true,
        hiddenViews: ["daily"],
      }}
      setData={vi.fn()}
    />,
  );
  const widget = within(
    await screen.findByRole("region", { name: "Habitica tasks" }),
  );
  const refresh = widget.getByRole("button", {
    name: "Refresh Habitica tasks",
  });
  expect(refresh).toHaveAttribute("aria-busy", "true");
  expect(refresh.querySelector("svg")).toHaveClass("refresh-icon--loading");
  expect(widget.getByText("To-dos and habits hidden.")).toBeVisible();
  respond(
    Response.json({
      success: true,
      data: [
        { id: "daily", type: "daily", text: "Private daily" },
        { id: "todo", type: "todo", text: "Private task", completed: false },
        { id: "done", type: "todo", text: "Completed task", completed: true },
        { id: "habit", type: "habit", text: "Private habit" },
      ],
    }),
  );
  expect(await widget.findByText("1 to-do and 1 habit hidden.")).toBeVisible();
  expect(refresh).toHaveAttribute("aria-busy", "false");
  expect(refresh.querySelector("svg")).not.toHaveClass("refresh-icon--loading");
  expect(widget.queryByText("Private task")).toBeNull();
  expect(widget.queryByText("Private habit")).toBeNull();
  expect(widget.queryByRole("radio")).toBeNull();
  await user.click(
    widget.getByRole("button", { name: "Show Habitica content" }),
  );
  const password = await widget.findByLabelText("Hidden content password");
  await user.type(password, "private");
  await user.click(
    within(password.closest("form")!).getByRole("button", {
      name: "Show Habitica content",
    }),
  );
  expect(await widget.findByText("Private task")).toBeInTheDocument();
  expect(widget.getAllByRole("radio")).toHaveLength(2);
  expect(widget.getByRole("radio", { name: "To-Dos" })).toBeChecked();
  await user.click(
    widget.getByRole("button", { name: "Hide Habitica content" }),
  );
  expect(widget.getByText("1 to-do and 1 habit hidden.")).toBeVisible();
  expect(widget.queryByText("Private task")).toBeNull();
});

it("shows the last counts on a new tab while Habitica is still loading", async () => {
  fakeBrowser.reset();
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(
      Response.json({
        success: true,
        data: [{ id: "habit", type: "habit", text: "Private habit" }],
      }),
    )
    .mockImplementation(() => new Promise(() => {}));
  vi.stubGlobal("fetch", fetchMock);
  await habiticaAccountItem.setValue({ userId: "demo", token: "demo-token" });
  const widget = (
    <Habitica
      instance={instance}
      data={{
        ...habiticaWidget.defaultData,
        hideOnOpen: true,
        hiddenViews: ["daily", "todo"],
      }}
      setData={vi.fn()}
    />
  );
  const { unmount } = render(widget);
  expect(await screen.findByText("1 habit hidden.")).toBeVisible();
  await waitFor(async () =>
    expect(await habiticaCountsItem.getValue()).toEqual({
      userId: "demo",
      counts: { dueDaily: 0, todo: 0, habit: 1 },
    }),
  );
  unmount();

  render(widget);
  expect(await screen.findByText("1 habit hidden.")).toBeVisible();
  expect(screen.queryByText("Habits hidden.", { exact: true })).toBeNull();
  expect(screen.queryByText("Private habit")).toBeNull();
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it("connects from the dashboard using the Habitica credentials form", async () => {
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
      <Habitica
        instance={instance}
        data={habiticaWidget.defaultData}
        setData={vi.fn()}
      />,
    );
    await user.click(
      await screen.findByRole("button", { name: "Connect Habitica" }),
    );
    expect(permission).not.toHaveBeenCalled();
    await user.type(
      screen.getByLabelText("Habitica User ID"),
      "dashboard-user",
    );
    await user.type(
      screen.getByLabelText("Habitica API token"),
      "dashboard-token",
    );
    await user.click(screen.getByRole("button", { name: "Connect Habitica" }));
    expect(
      await screen.findByRole("button", { name: "Refresh Habitica tasks" }),
    ).toBeInTheDocument();
    expect(await habiticaAccountItem.getValue()).toMatchObject({
      userId: "dashboard-user",
    });
  } finally {
    permission.mockRestore();
  }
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
    expect(await habiticaCountsItem.getValue()).toEqual({
      userId: "test-id",
      counts: { dueDaily: 0, todo: 0, habit: 0 },
    });
    await user.click(screen.getByRole("button", { name: "Disconnect" }));
    await screen.findByRole("button", { name: "Connect Habitica" });
    expect(await habiticaCountsItem.getValue()).toBeNull();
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
          {
            _id: "d1",
            type: "daily",
            text: "Stretch",
            completed: false,
            isDue: true,
          },
          {
            _id: "d2",
            type: "daily",
            text: "Read",
            completed: true,
            isDue: true,
          },
          { _id: "d3", type: "daily", text: "Weekend walk", isDue: false },
          {
            id: "h1",
            type: "habit",
            text: "Drink water",
            up: true,
            down: false,
          },
          {
            id: "h2",
            type: "habit",
            text: "Stay up late",
            up: false,
            down: true,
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

  const setData = vi.fn();
  const { rerender } = render(
    <Habitica
      instance={instance}
      data={habiticaWidget.defaultData}
      setData={setData}
    />,
  );
  const widget = within(
    await screen.findByRole("region", { name: "Habitica tasks" }),
  );
  await user.click(
    await widget.findByRole("button", { name: "Complete Stretch" }),
  );
  await widget.findByRole("button", { name: "Reopen Stretch" });
  expect(widget.getByRole("button", { name: "Reopen Read" })).toBeVisible();
  expect(widget.queryByText("Weekend walk")).toBeNull();
  expect(widget.queryByRole("button", { name: "Show all Dailies" })).toBeNull();
  await user.click(widget.getByRole("radio", { name: "Habits" }));
  const remembered = {
    ...habiticaWidget.defaultData,
    lastView: "habit",
  } as const;
  expect(setData).toHaveBeenCalledWith(remembered);
  rerender(
    <Habitica instance={instance} data={remembered} setData={setData} />,
  );
  expect(
    widget.queryByRole("button", { name: "Score Drink water down" }),
  ).toBeNull();
  await user.click(
    widget.getByRole("button", { name: "Score Drink water up" }),
  );
  expect(
    await widget.findByText("Positive score recorded for Drink water."),
  ).toBeVisible();
  await user.click(
    widget.getByRole("button", { name: "Score Stay up late down" }),
  );
  expect(
    await widget.findByText("Negative score recorded for Stay up late."),
  ).toBeVisible();
  expect(
    fetchMock.mock.calls.map(([url]) => new URL(String(url)).pathname),
  ).toEqual([
    "/api/v3/tasks/user",
    "/api/v3/tasks/d1/score/up",
    "/api/v3/tasks/h1/score/up",
    "/api/v3/tasks/h2/score/down",
  ]);
  expect(
    new URL(String(fetchMock.mock.calls[0]![0])).searchParams.get("dueDate"),
  ).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  expect(fetchMock.mock.calls[0]![1]?.headers).toMatchObject({
    "X-API-User": "account-id",
    "X-API-Key": "test-token",
    "X-Client": "11111111-1111-4111-8111-111111111111-Weborg",
  });
});
