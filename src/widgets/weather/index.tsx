import { defineWidget, type WidgetSettingsProps } from "@/core/widgets/types";
import { SelectField } from "@/ui/fields";
import WeatherLocationSettings from "@/ui/WeatherLocationSettings";

import Weather from "./Weather";

export interface WeatherData {
  unit: "c" | "f";
}

function WeatherSettings({ data, setData }: WidgetSettingsProps<WeatherData>) {
  return (
    <>
      <WeatherLocationSettings />
      <SelectField
        label="Temperature unit"
        options={[
          { value: "c", label: "Celsius (°C)" },
          { value: "f", label: "Fahrenheit (°F)" },
        ]}
        value={data.unit}
        onChange={(unit) => setData({ unit })}
      />
    </>
  );
}

export const weatherWidget = defineWidget<WeatherData>({
  type: "weather",
  surface: "card",
  name: "Weather",
  description: "Current conditions and a seven-day forecast.",
  defaultData: { unit: "c" },
  dataVersion: 1,
  Component: Weather,
  Settings: WeatherSettings,
});
