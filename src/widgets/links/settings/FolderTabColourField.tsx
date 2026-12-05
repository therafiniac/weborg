import { normalizeColour } from "@/core/appearance/appearance";
import { CheckboxField, OptionalColourField } from "@/ui/fields";
import Swatches from "@/ui/Swatches";

import { glassPreset } from "../style";

// The accent colours from https://catppuccin.com/palette/#mocha
const mocha = [
  ["Rosewater", "#f5e0dc"],
  ["Flamingo", "#f2cdcd"],
  ["Pink", "#f5c2e7"],
  ["Mauve", "#cba6f7"],
  ["Red", "#f38ba8"],
  ["Maroon", "#eba0ac"],
  ["Peach", "#fab387"],
  ["Yellow", "#f9e2af"],
  ["Green", "#a6e3a1"],
  ["Teal", "#94e2d5"],
  ["Sky", "#89dceb"],
  ["Sapphire", "#74c7ec"],
  ["Blue", "#89b4fa"],
  ["Lavender", "#b4befe"],
] as const;

const extended = [
  ["Raspberry", "#d55885"],
  ["Coral", "#dc727b"],
  ["Terracotta", "#cc805c"],
  ["Amber", "#c59849"],
  ["Olive", "#8b9e55"],
  ["Fern", "#5caa75"],
  ["Jade", "#459e95"],
  ["Ocean", "#428bbf"],
  ["Indigo", "#657bd4"],
  ["Orchid", "#a378d5"],
] as const;

export default function FolderTabColourField({
  value,
  onChange,
  tintPanel,
  onTintPanelChange,
}: {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  tintPanel: boolean;
  onTintPanelChange: (tint: boolean) => void;
}) {
  const colour = normalizeColour(value)?.toLowerCase();
  const swatches = [...mocha, ...extended].map(([name, hex]) => ({
    id: hex,
    name,
    background: hex,
    active: colour === hex,
  }));

  return (
    <details className="settings-details">
      <summary>Folder colours</summary>
      <OptionalColourField
        label="Folder colour"
        value={colour}
        fallback={glassPreset.accent}
        onChange={onChange}
      />
      <Swatches
        label="Colour presets"
        swatches={swatches}
        onSelect={onChange}
      />
      <details className="settings-details">
        <summary>Advanced</summary>
        <CheckboxField
          label="Tint the panel too"
          checked={tintPanel}
          disabled={!colour}
          onChange={onTintPanelChange}
        />
      </details>
    </details>
  );
}
