import { browser } from "wxt/browser";
import { storage } from "wxt/utils/storage";

import { isRecord } from "@/core/storage/guards";

import {
  WEATHER_FORECAST_ORIGIN,
  WEATHER_FORECAST_URL,
  WEATHER_SEARCH_ORIGIN,
  WEATHER_SEARCH_URL,
} from "./config";

export interface WeatherCity {
  id: number;
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
}

interface ForecastDay {
  date: string;
  code: number;
  low: number | null;
  high: number | null;
  precipitationChance: number | null;
}

interface Forecast {
  temperature: number;
  feelsLike: number | null;
  code: number;
  day: boolean;
  days: ForecastDay[];
}

interface WeatherSnapshot {
  cityId: number;
  checkedAt: number;
  fetchedAt: number;
  forecast: Forecast | null;
  issue?: "access" | "unavailable";
}

export const weatherCityItem = storage.defineItem<WeatherCity | null>(
  "local:weather-city",
  { fallback: null },
);

export const weatherSnapshotItem = storage.defineItem<WeatherSnapshot | null>(
  "local:weather-snapshot",
  { fallback: null },
);

const forecastLifetime = 30 * 60_000;
const retryDelay = 5 * 60_000;

export function cityLabel(city: WeatherCity) {
  return [
    ...new Set([city.name, city.region, city.country].filter(Boolean)),
  ].join(", ");
}

function weatherAccess(origins: string[]) {
  return {
    origins,
    ...(import.meta.env.FIREFOX && { data_collection: ["locationInfo"] }),
  };
}

export function requestWeatherAccess() {
  return browser.permissions.request(
    weatherAccess([WEATHER_SEARCH_ORIGIN, WEATHER_FORECAST_ORIGIN]),
  );
}

async function readWeatherJson(
  endpoint: string,
  params: Record<string, string>,
) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams(params).toString();
  const response = await fetch(url, {
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error("Open-Meteo request failed.");
  return (await response.json()) as unknown;
}

const numberOrNull = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

export async function searchWeatherCities(
  query: string,
): Promise<WeatherCity[]> {
  const result = await readWeatherJson(WEATHER_SEARCH_URL, {
    name: query,
    count: "6",
    language: navigator.language.split("-")[0] || "en",
  });
  if (!isRecord(result) || result.error)
    throw new Error("Invalid city search response.");

  return (Array.isArray(result.results) ? result.results : []).flatMap(
    (entry: unknown) => {
      if (!isRecord(entry) || typeof entry.name !== "string") return [];
      const id = numberOrNull(entry.id);
      const latitude = numberOrNull(entry.latitude);
      const longitude = numberOrNull(entry.longitude);
      if (id === null || latitude === null || longitude === null) return [];
      return [
        {
          id,
          name: entry.name,
          region: typeof entry.admin1 === "string" ? entry.admin1 : "",
          country: typeof entry.country === "string" ? entry.country : "",
          latitude,
          longitude,
        },
      ];
    },
  );
}

async function fetchWeather(city: WeatherCity): Promise<Forecast> {
  const result = await readWeatherJson(WEATHER_FORECAST_URL, {
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    timezone: "auto",
    current: "temperature_2m,apparent_temperature,weather_code,is_day",
    daily:
      "weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max",
    forecast_days: "7",
  });
  if (!isRecord(result) || !isRecord(result.current) || !isRecord(result.daily))
    throw new Error("Invalid forecast response.");

  const { current, daily } = result;
  const temperature = numberOrNull(current.temperature_2m);
  const code = numberOrNull(current.weather_code);
  if (temperature === null || code === null || !Array.isArray(daily.time))
    throw new Error("Incomplete forecast response.");

  const dailyNumber = (key: string, index: number) => {
    const values = daily[key];
    return Array.isArray(values) ? numberOrNull(values[index]) : null;
  };

  return {
    temperature,
    code,
    feelsLike: numberOrNull(current.apparent_temperature),
    day: current.is_day === 1,
    days: daily.time.slice(0, 7).flatMap((date: unknown, index) => {
      const code = dailyNumber("weather_code", index);
      if (
        typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(date)) ||
        code === null
      )
        return [];
      return [
        {
          date,
          code,
          low: dailyNumber("temperature_2m_min", index),
          high: dailyNumber("temperature_2m_max", index),
          precipitationChance: dailyNumber(
            "precipitation_probability_max",
            index,
          ),
        },
      ];
    }),
  };
}

let refreshInProgress: Promise<void> | undefined;

export function refreshWeather(city: WeatherCity, accessRestored = false) {
  const work = async () => {
    if ((await weatherCityItem.getValue())?.id !== city.id) return;
    const saved = await weatherSnapshotItem.getValue();
    const previous = saved?.cityId === city.id ? saved : null;
    const checkedAt = Date.now();
    const lifetime = previous?.issue ? retryDelay : forecastLifetime;
    if (
      previous &&
      checkedAt - previous.checkedAt < lifetime &&
      !(accessRestored && previous.issue === "access")
    )
      return;

    let next: WeatherSnapshot = {
      cityId: city.id,
      checkedAt,
      fetchedAt: previous?.fetchedAt ?? 0,
      forecast: previous?.forecast ?? null,
    };
    try {
      if (
        await browser.permissions.contains(
          weatherAccess([WEATHER_FORECAST_ORIGIN]),
        )
      ) {
        const forecast = await fetchWeather(city);
        next = { ...next, forecast, fetchedAt: Date.now() };
      } else {
        next.issue = "access";
      }
    } catch {
      next.issue = "unavailable";
    }
    if ((await weatherCityItem.getValue())?.id === city.id)
      await weatherSnapshotItem.setValue(next);
  };
  // Web Locks share the cache across extension tabs. The promise also
  // serializes calls within this page on browsers without Web Locks.
  const refresh = async () =>
    await (navigator.locks?.request("weborg-weather", work) ?? work());
  const pending = refreshInProgress
    ? refreshInProgress.then(refresh, refresh)
    : refresh();
  refreshInProgress = pending;
  return pending.finally(() => {
    if (refreshInProgress === pending) refreshInProgress = undefined;
  });
}
