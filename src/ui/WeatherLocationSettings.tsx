import { useState } from "react";

import { useStorageItem } from "@/core/storage/useStorageItem";
import { WEATHER_CREDIT_URL } from "@/core/weather/config";
import {
  cityLabel,
  refreshWeather,
  requestWeatherAccess,
  weatherCityItem,
  weatherSnapshotItem,
  searchWeatherCities,
  type WeatherCity,
} from "@/core/weather/weather";
import { TextField } from "@/ui/fields";

export default function WeatherLocationSettings() {
  const [city, setCity] = useStorageItem(weatherCityItem);
  const [snapshot] = useStorageItem(weatherSnapshotItem);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<WeatherCity[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const search = async () => {
    setBusy(true);
    setResults([]);
    setMessage("");
    try {
      if (!(await requestWeatherAccess())) {
        setMessage("Allow Open-Meteo access to search for a city.");
        return;
      }
      const matches = await searchWeatherCities(query.trim());
      setResults(matches);
      if (!matches.length) setMessage("No matching cities found.");
    } catch {
      setMessage("Could not search for cities. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const restoreAccess = async (selected: WeatherCity) => {
    setBusy(true);
    setMessage("");
    try {
      if (await requestWeatherAccess()) await refreshWeather(selected, true);
      else setMessage("Allow Open-Meteo access to get the forecast.");
    } catch {
      setMessage("Could not restore weather access. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const select = async (next: WeatherCity | null) => {
    setBusy(true);
    setMessage("");
    try {
      await setCity(next);
      setQuery("");
      setResults([]);
    } catch {
      setMessage("Could not save the weather city. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy && query.trim().length >= 2) void search();
      }}
    >
      {city && (
        <div className="weather-city-settings__saved">
          <span>Selected city · {cityLabel(city)}</span>
          <button
            type="button"
            className="button"
            disabled={busy}
            onClick={() => void select(null)}
          >
            Clear city
          </button>
        </div>
      )}
      <TextField
        label="Weather city"
        type="search"
        value={query}
        disabled={busy}
        placeholder="e.g. Guwahati"
        onChange={(value) => {
          setQuery(value);
          setResults([]);
          setMessage("");
        }}
        hint="Weborg sends this search to Open-Meteo and shares the chosen city between the Weather widget and background."
      />
      <button
        className="button"
        type="submit"
        disabled={busy || query.trim().length < 2}
      >
        {busy ? "Please wait…" : "Find city"}
      </button>
      {city && snapshot?.cityId === city.id && snapshot.issue === "access" && (
        <button
          className="button"
          type="button"
          disabled={busy}
          onClick={() => void restoreAccess(city)}
        >
          Allow weather access
        </button>
      )}
      {message && (
        <p role="status" className="hint">
          {message}
        </p>
      )}
      {results.length > 0 && (
        <ul className="weather-city-results" aria-label="Matching cities">
          {results.map((match) => (
            <li key={match.id}>
              <button
                className="button"
                type="button"
                disabled={busy}
                onClick={() => void select(match)}
              >
                {cityLabel(match)}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="hint">
        Weather data from{" "}
        <a href={WEATHER_CREDIT_URL} target="_blank" rel="noreferrer">
          Open-Meteo
        </a>
      </p>
    </form>
  );
}
