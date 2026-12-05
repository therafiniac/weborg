import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSun,
  Moon,
  Snowflake,
  Sun,
} from "lucide-react";

import { weatherCondition } from "@/core/weather/conditions";
import { WEATHER_CREDIT_URL } from "@/core/weather/config";
import { useWeather } from "@/core/weather/useWeather";
import { cityLabel } from "@/core/weather/weather";
import type { WidgetProps } from "@/core/widgets/types";

import type { WeatherData } from ".";
import "./Weather.css";

const conditions = {
  clear: { day: Sun, night: Moon, label: "Clear" },
  partlyCloudy: { day: CloudSun, night: CloudMoon, label: "Partly cloudy" },
  cloudy: { day: Cloud, label: "Cloudy" },
  fog: { day: CloudFog, label: "Fog" },
  rain: { day: CloudRain, label: "Rain" },
  snow: { day: Snowflake, label: "Snow" },
  storm: { day: CloudLightning, label: "Thunderstorms" },
  unknown: { day: Cloud, label: "Conditions unavailable" },
};

const forecastDay = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  timeZone: "UTC",
});

function conditionDisplay(code: number, daylight = true) {
  const condition = conditions[weatherCondition(code)];
  return {
    label: condition.label,
    Icon: !daylight && "night" in condition ? condition.night : condition.day,
  };
}

export default function Weather({ data }: WidgetProps<WeatherData>) {
  const { city, forecast, issue } = useWeather();
  const fahrenheit = data.unit === "f";
  const unit = fahrenheit ? "F" : "C";
  const degrees = (temperature: number | null) =>
    temperature === null
      ? "—"
      : `${Math.round(fahrenheit ? temperature * 1.8 + 32 : temperature)}°`;

  const current = forecast && conditionDisplay(forecast.code, forecast.day);
  return (
    <section className="weather-widget widget-surface" aria-label="Weather">
      <h2>{city ? city.name : "Weather"}</h2>
      {city && cityLabel(city) !== city.name && (
        <p className="weather-widget__location">
          {cityLabel(city).slice(city.name.length + 2)}
        </p>
      )}
      {city === null && <p>Choose your city in the Weather widget settings.</p>}
      {city && forecast && current && (
        <>
          <div className="weather-widget__current">
            <div className="weather-widget__temperature">
              <current.Icon size={36} strokeWidth={1.7} aria-hidden />
              <strong>
                {degrees(forecast.temperature)}
                {unit}
              </strong>
            </div>
            <div className="weather-widget__condition">
              <strong>{current.label}</strong>
              {forecast.feelsLike !== null && (
                <span>
                  Feels like {degrees(forecast.feelsLike)}
                  {unit}
                </span>
              )}
            </div>
          </div>
          {forecast.days.length > 0 && (
            <details className="weather-widget__forecast" open>
              <summary>7-day forecast</summary>
              <ul>
                {forecast.days.map(
                  ({ date, code, high, low, precipitationChance }, index) => {
                    const { label, Icon } = conditionDisplay(code);
                    return (
                      <li key={date}>
                        <span>
                          {index === 0
                            ? "Today"
                            : forecastDay.format(new Date(date))}
                        </span>
                        <Icon size={16} role="img" aria-label={label} />
                        <span className="weather-widget__rain">
                          {precipitationChance !== null && (
                            <span
                              aria-label={`${precipitationChance}% chance of precipitation`}
                            >
                              {precipitationChance}%
                            </span>
                          )}
                        </span>
                        <span className="weather-widget__range">
                          <span aria-label={`Low ${degrees(low)}`}>
                            {degrees(low)}
                          </span>
                          <strong aria-label={`High ${degrees(high)}`}>
                            {degrees(high)}
                          </strong>
                        </span>
                      </li>
                    );
                  },
                )}
              </ul>
            </details>
          )}
        </>
      )}
      {city && issue && (
        <p role="status">
          {issue === "access"
            ? "Allow Open-Meteo access in the Weather settings."
            : forecast
              ? "Showing the last available forecast."
              : "Weather is temporarily unavailable."}
        </p>
      )}
      {city && !forecast && !issue && <p role="status">Loading weather…</p>}
      <a
        className="weather-widget__credit"
        href={WEATHER_CREDIT_URL}
        target="_blank"
        rel="noreferrer"
      >
        Open-Meteo
      </a>
    </section>
  );
}
