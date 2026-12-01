import {
  CAROUSEL_CAPACITY,
  countWidgetsAt,
  POSITIONS,
  POSITION_LABELS,
} from "@/core/layout/positions";
import type { Settings } from "@/core/storage/settings";
import { setWidgetCarousels } from "@/core/widgets/actions";
import { SelectField } from "@/ui/fields";

import "./PositionLayoutSettings.css";

export default function PositionLayoutSettings({
  settings,
  onChange,
}: {
  settings: Settings;
  onChange: (settings: Settings) => void;
}) {
  const selected = settings.carouselPositions;
  const positions = POSITIONS.map((position) => ({
    position,
    count: countWidgetsAt(settings.widgets, position),
    carousel: selected.includes(position),
  }));
  const allEnabled = selected.length === POSITIONS.length;
  const overCapacity = positions.some(({ count }) => count > CAROUSEL_CAPACITY);

  return (
    <div className="position-layout">
      <button
        type="button"
        className="position-layout__master"
        aria-pressed={allEnabled ? true : selected.length > 0 ? "mixed" : false}
        disabled={overCapacity}
        onClick={() =>
          onChange(setWidgetCarousels(settings, allEnabled ? [] : POSITIONS))
        }
      >
        <span>Carousel in all positions</span>
        <span className="position-layout__switch" aria-hidden />
      </button>
      <div
        className="position-layout__grid"
        role="group"
        aria-label="Carousel by position"
      >
        {positions.map(({ position, count, carousel }) => (
          <button
            key={position}
            type="button"
            className="position-layout__position"
            aria-label={`${POSITION_LABELS[position]} carousel`}
            aria-pressed={carousel}
            disabled={count > CAROUSEL_CAPACITY}
            onClick={() =>
              onChange(
                setWidgetCarousels(
                  settings,
                  carousel
                    ? selected.filter((entry) => entry !== position)
                    : [...selected, position],
                ),
              )
            }
          >
            <span className="position-layout__name">
              {POSITION_LABELS[position]}
            </span>
            <span className="position-layout__mode">
              {carousel ? "Carousel" : count === 1 ? "Standalone" : "Stack"}
              <span className="position-layout__count">
                {carousel ? `${count}/${CAROUSEL_CAPACITY}` : count}
              </span>
            </span>
          </button>
        ))}
      </div>
      {selected.length > 0 && (
        <details className="settings-details">
          <summary>Carousel startup</summary>
          <p className="hint">
            Choose which widget each carousel shows in a new tab.
          </p>
          {selected.map((position) => (
            <SelectField
              key={position}
              label={`${POSITION_LABELS[position]} opens with`}
              value={
                settings.rememberCarouselPositions.includes(position)
                  ? "last"
                  : "first"
              }
              options={[
                { value: "first", label: "First widget" },
                { value: "last", label: "Last viewed widget" },
              ]}
              onChange={(startup) =>
                onChange({
                  ...settings,
                  rememberCarouselPositions:
                    startup === "last"
                      ? [...settings.rememberCarouselPositions, position]
                      : settings.rememberCarouselPositions.filter(
                          (entry) => entry !== position,
                        ),
                })
              }
            />
          ))}
        </details>
      )}
      {overCapacity && (
        <p className="hint">
          Move widgets out of positions with more than {CAROUSEL_CAPACITY} to
          enable their carousels.
        </p>
      )}
    </div>
  );
}
