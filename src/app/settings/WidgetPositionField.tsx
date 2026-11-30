import {
  POSITIONS,
  POSITION_LABELS,
  type Position,
} from "@/core/layout/positions";
import type { Settings } from "@/core/storage/settings";
import { canAddWidgetAt } from "@/core/widgets/actions";
import { SelectField } from "@/ui/fields";

export default function WidgetPositionField({
  settings,
  label,
  value,
  currentPosition,
  onChange,
}: {
  settings: Settings;
  label: string;
  value: Position;
  currentPosition?: Position;
  onChange: (position: Position) => void;
}) {
  return (
    <SelectField
      label={label}
      value={value}
      options={POSITIONS.map((position) => {
        const full = !canAddWidgetAt(settings, position);
        return {
          value: position,
          label: full
            ? `${POSITION_LABELS[position]} (carousel full)`
            : POSITION_LABELS[position],
          disabled: full && position !== currentPosition,
        };
      })}
      onChange={onChange}
    />
  );
}
