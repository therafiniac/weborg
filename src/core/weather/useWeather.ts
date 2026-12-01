import { useEffect, useState } from "react";
import { browser } from "wxt/browser";

import { useStorageItem } from "@/core/storage/useStorageItem";

import {
  refreshWeather,
  weatherCityItem,
  weatherSnapshotItem,
} from "./weather";

const checkInterval = 5 * 60_000;
const usableLifetime = 3 * 60 * 60_000;

export function useWeather(enabled = true) {
  const [city] = useStorageItem(weatherCityItem);
  const [saved] = useStorageItem(weatherSnapshotItem);
  const [checkedAt, setCheckedAt] = useState(Date.now);

  useEffect(() => {
    if (!enabled || !city) return;
    const check = () => {
      if (document.visibilityState === "hidden") return;
      setCheckedAt(Date.now());
      void refreshWeather(city).catch(() =>
        console.error("Weborg: could not update saved weather."),
      );
    };
    const onAccessAdded = () => {
      void refreshWeather(city, true).catch(() =>
        console.error("Weborg: could not update saved weather."),
      );
    };
    check();
    const timer = window.setInterval(check, checkInterval);
    document.addEventListener("visibilitychange", check);
    browser.permissions.onAdded.addListener(onAccessAdded);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      browser.permissions.onAdded.removeListener(onAccessAdded);
    };
  }, [city, enabled]);

  const snapshot = city && saved?.cityId === city.id ? saved : null;
  return {
    city,
    forecast:
      snapshot && checkedAt - snapshot.fetchedAt < usableLifetime
        ? snapshot.forecast
        : null,
    issue: snapshot?.issue,
  };
}
