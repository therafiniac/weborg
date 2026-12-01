import type { WidgetSettingsProps } from "@/core/widgets/types";
import { CheckboxField, RangeField, SelectField } from "@/ui/fields";

import { habiticaViews, visibleHabiticaViews, type HabiticaData } from ".";
import HabiticaAccountSettings from "./HabiticaAccountSettings";

export default function HabiticaSettings({
  data,
  setData,
}: WidgetSettingsProps<HabiticaData>) {
  const visibleViews = visibleHabiticaViews(data.hiddenViews);
  const defaultView =
    visibleViews.find(({ value }) => value === data.view) ?? visibleViews[0]!;

  return (
    <>
      <HabiticaAccountSettings />
      <SelectField
        label="Default view"
        options={visibleViews}
        value={defaultView.value}
        onChange={(view) => setData({ ...data, view, lastView: null })}
      />
      <fieldset className="habitica-settings__tabs">
        <legend>Visible tabs</legend>
        {habiticaViews.map(({ value, label }) => {
          const checked = visibleViews.some((option) => option.value === value);
          return (
            <CheckboxField
              key={value}
              label={label}
              checked={checked}
              disabled={checked && visibleViews.length === 1}
              onChange={(show) => {
                const next = new Set(
                  visibleViews.map((option) => option.value),
                );
                if (show) next.add(value);
                else next.delete(value);
                const hiddenViews = habiticaViews
                  .filter((option) => !next.has(option.value))
                  .map((option) => option.value);
                const view = next.has(defaultView.value)
                  ? defaultView.value
                  : visibleHabiticaViews(hiddenViews)[0]!.value;
                const lastView =
                  data.lastView && next.has(data.lastView)
                    ? data.lastView
                    : null;
                setData({ ...data, view, hiddenViews, lastView });
              }}
            />
          );
        })}
      </fieldset>
      <CheckboxField
        label="Hide Habitica content when a new tab opens"
        checked={data.hideOnOpen}
        onChange={(hideOnOpen) => setData({ ...data, hideOnOpen })}
      />
      <RangeField
        label="Tasks shown"
        min={3}
        max={25}
        value={data.maxTasks}
        onChange={(maxTasks) => setData({ ...data, maxTasks })}
      />
    </>
  );
}
