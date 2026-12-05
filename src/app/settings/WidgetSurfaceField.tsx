import type { WidgetSurface } from "@/core/appearance/appearance";
import { SelectField } from "@/ui/fields";

const surfaceOptions = [
  { value: "glass", label: "Glass" },
  { value: "solid", label: "Solid" },
  { value: "outline", label: "Outline" },
  { value: "plain", label: "Plain" },
] as const;

export default function WidgetSurfaceField({
  value,
  onChange,
  perWidget = false,
}: {
  value: WidgetSurface | undefined;
  onChange: (value: WidgetSurface | undefined) => void;
  perWidget?: boolean;
}) {
  return (
    <>
      <SelectField<WidgetSurface | "">
        label={perWidget ? "Widget surface" : "Default widget surface"}
        value={value ?? ""}
        options={[
          {
            value: "",
            label: perWidget ? "Use dashboard default" : "Widget defaults",
          },
          ...surfaceOptions,
        ]}
        onChange={(surface) => onChange(surface || undefined)}
      />
      {value && (
        <button
          type="button"
          className="link-button"
          onClick={() => onChange(undefined)}
        >
          Reset surface
        </button>
      )}
    </>
  );
}
