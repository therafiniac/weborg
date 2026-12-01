import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeBrowser } from "wxt/testing/fake-browser";

import { createBackup } from "@/core/storage/backup";
import App from "@/entrypoints/newtab/App";

beforeEach(() => fakeBrowser.reset());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("runs the weather background and widget separately and shares the city forecast when both are active", async () => {
  vi.spyOn(fakeBrowser.permissions.onAdded, "addListener").mockImplementation(
    () => {},
  );
  vi.spyOn(
    fakeBrowser.permissions.onAdded,
    "removeListener",
  ).mockImplementation(() => {});
  vi.spyOn(fakeBrowser.permissions, "contains").mockImplementation(
    async () => true,
  );
  const access = vi.spyOn(fakeBrowser.permissions, "request");
  access
    .mockImplementationOnce(async () => false)
    .mockImplementation(async () => true);
  const fetchWeather = vi.fn(async (url: URL) =>
    Response.json(
      url.hostname === "geocoding-api.open-meteo.com"
        ? {
            results: [
              {
                id: 1271476,
                name: "Guwahati",
                admin1: "Assam",
                country: "India",
                latitude: 26.18,
                longitude: 91.75,
              },
            ],
          }
        : {
            current: {
              temperature_2m: 20,
              apparent_temperature: 18,
              weather_code: 61,
              is_day: 1,
            },
            daily: {
              time: ["2026-12-01"],
              weather_code: [61],
              temperature_2m_min: [17],
              temperature_2m_max: [23],
              precipitation_probability_max: [80],
            },
          },
    ),
  );
  vi.stubGlobal("fetch", fetchWeather);

  const user = userEvent.setup();
  const { container } = render(<App />);
  await user.click(
    await screen.findByRole("button", { name: "Open settings" }),
  );
  const layer = container.querySelector<HTMLElement>(".background__layer")!;
  const original = layer.style.backgroundImage;

  await user.click(screen.getByRole("radio", { name: "Weather" }));
  expect(fetchWeather).not.toHaveBeenCalled();
  expect(layer.style.backgroundImage).toBe(original);
  await user.type(screen.getByLabelText("Weather city"), "Guwahati");
  await user.click(screen.getByRole("button", { name: "Find city" }));
  expect(
    await screen.findByText("Allow Open-Meteo access to search for a city."),
  ).toBeVisible();
  expect(fetchWeather).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Find city" }));
  await user.click(
    await screen.findByRole("button", { name: "Guwahati, Assam, India" }),
  );
  await waitFor(() => expect(layer.style.backgroundImage).toContain("140deg"));
  expect(screen.queryByRole("region", { name: "Weather" })).toBeNull();

  await user.click(screen.getByRole("tab", { name: "Widgets" }));
  await user.selectOptions(screen.getByLabelText("Widget to add"), "weather");
  await user.click(screen.getByRole("button", { name: "Add widget" }));
  const settings = within(screen.getByRole("dialog", { name: "Settings" }));
  await user.click(settings.getByRole("button", { name: "Weather" }));
  expect(
    settings.getByText("Selected city · Guwahati, Assam, India"),
  ).toBeVisible();
  await user.selectOptions(settings.getByLabelText("Temperature unit"), "f");
  await user.click(settings.getByRole("button", { name: "Close settings" }));
  const widget = within(await screen.findByRole("region", { name: "Weather" }));
  expect(await widget.findByText("68°F")).toBeVisible();
  expect(widget.getByText("80%")).toBeVisible();

  await user.click(screen.getByRole("button", { name: "Open settings" }));
  await user.click(screen.getByRole("tab", { name: "Background" }));
  await user.click(screen.getByRole("radio", { name: "Dynamic" }));
  expect(layer.style.backgroundImage).toBe(original);
  await user.click(settings.getByRole("button", { name: "Close settings" }));
  expect(widget.getByText("68°F")).toBeVisible();
  expect(fetchWeather.mock.calls.map(([url]) => url.hostname)).toEqual([
    "geocoding-api.open-meteo.com",
    "api.open-meteo.com",
  ]);
  const backup = JSON.stringify(await createBackup());
  expect(backup).not.toContain("Guwahati");
});
