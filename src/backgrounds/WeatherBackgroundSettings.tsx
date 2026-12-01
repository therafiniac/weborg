import WeatherLocationSettings from "@/ui/WeatherLocationSettings";

export default function WeatherBackgroundSettings() {
  return (
    <>
      <p className="hint">
        The gradient follows the weather and daylight in your chosen city.
      </p>
      <WeatherLocationSettings />
    </>
  );
}
