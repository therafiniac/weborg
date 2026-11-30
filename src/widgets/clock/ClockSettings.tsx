import { timeZones, type HourCycle } from "@/core/time/format";
import type { WidgetSettingsProps } from "@/core/widgets/types";
import { CheckboxField, RangeField, SelectField } from "@/ui/fields";

import type { ClockData } from ".";
import {
  CLOCK_SIZE_MAX,
  CLOCK_SIZE_MIN,
  clockPartLabels,
  clockPartSize,
  type ClockPart,
} from "./sizes";

const zoneOptions = [
  { value: "", label: "This device's time zone" },
  ...timeZones().map((zone) => ({
    value: zone,
    label: zone.replaceAll("_", " "),
  })),
];

export default function ClockSettings({
  data,
  setData,
}: WidgetSettingsProps<ClockData>) {
  const parts: ClockPart[] = ["hour", "minute"];
  if (data.showSeconds) parts.push("second");
  if (data.hourCycle !== "24") parts.push("dayPeriod");
  if (data.showDate) parts.push("weekday", "month", "day");

  return (
    <>
      <SelectField<HourCycle>
        label="Hour format"
        value={data.hourCycle}
        options={[
          { value: "auto", label: "Automatic (from your language)" },
          { value: "12", label: "12-hour" },
          { value: "24", label: "24-hour" },
        ]}
        onChange={(hourCycle) => setData({ ...data, hourCycle })}
      />
      <SelectField
        label="Time zone"
        value={data.timeZone}
        options={zoneOptions}
        onChange={(timeZone) => setData({ ...data, timeZone })}
      />
      <CheckboxField
        label="Show seconds"
        checked={data.showSeconds}
        onChange={(showSeconds) => setData({ ...data, showSeconds })}
      />
      <CheckboxField
        label="Show date"
        checked={data.showDate}
        onChange={(showDate) => setData({ ...data, showDate })}
      />
      <fieldset className="clock-size-settings">
        <legend>Element sizes</legend>
        <div className="clock-size-settings__fields">
          {parts.map((part) => (
            <RangeField
              key={part}
              label={`${clockPartLabels[part]} size`}
              min={CLOCK_SIZE_MIN}
              max={CLOCK_SIZE_MAX}
              step={5}
              unit="%"
              value={clockPartSize(data.partSizes, part)}
              onChange={(size) =>
                setData({
                  ...data,
                  partSizes: { ...data.partSizes, [part]: size },
                })
              }
            />
          ))}
        </div>
      </fieldset>
    </>
  );
}
