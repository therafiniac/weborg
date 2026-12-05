import type { WidgetSurface } from "@/core/appearance/appearance";
import {
  CheckboxField,
  OptionalColourField,
  RangeField,
  SelectField,
} from "@/ui/fields";

import {
  glassPreset,
  linkStyleMode,
  plainPreset,
  usesDefaultLinkTextColour,
  type LinkStyle,
  type LinksPanelLayout,
} from "./style";

interface Props {
  style: LinkStyle;
  tabs: boolean;
  surface?: WidgetSurface;
  onChange: (style: LinkStyle) => void;
}

export default function StyleEditor({ style, tabs, surface, onChange }: Props) {
  const set = (patch: Partial<LinkStyle>) => onChange({ ...style, ...patch });
  const mode = linkStyleMode(style.mode, surface);
  const plain = mode === "plain";
  const glass = mode === "tiles";
  const defaults = plain ? plainPreset : glassPreset;

  return (
    <>
      <CheckboxField
        label="Show names"
        checked={style.showNames}
        onChange={(showNames) => set({ showNames })}
      />

      <details className="settings-details">
        <summary>Text and icons</summary>
        <OptionalColourField
          label="Text colour"
          value={
            usesDefaultLinkTextColour(style) ? undefined : style.textColour
          }
          fallback={defaults.textColour}
          onChange={(textColour) =>
            set({
              textColour: textColour ?? defaults.textColour,
              textColourAuto: textColour === undefined,
            })
          }
        />
        <OptionalColourField
          label="Hover text colour"
          value={style.textHoverColour}
          fallback={style.textColour}
          onChange={(textHoverColour) => set({ textHoverColour })}
        />
        <RangeField
          label="Text size"
          unit="px"
          min={10}
          max={32}
          value={style.fontSize}
          onChange={(fontSize) => set({ fontSize })}
        />
        <RangeField
          label="Text weight"
          min={300}
          max={800}
          step={100}
          value={style.fontWeight}
          onChange={(fontWeight) => set({ fontWeight })}
        />
        <RangeField
          label="Icon size"
          unit="px"
          min={12}
          max={64}
          value={style.iconSize}
          onChange={(iconSize) => set({ iconSize })}
        />
        <RangeField
          label="Gap"
          unit="px"
          min={0}
          max={80}
          value={style.gap}
          onChange={(gap) => set({ gap })}
        />
      </details>

      {!plain && (
        <details className="settings-details">
          <summary>Tiles</summary>
          <RangeField
            label="Tile width"
            unit="px"
            min={40}
            max={320}
            value={style.tileWidth}
            onChange={(tileWidth) => set({ tileWidth })}
          />
          <RangeField
            label="Tile height"
            unit="px"
            min={32}
            max={200}
            value={style.tileHeight}
            onChange={(tileHeight) => set({ tileHeight })}
          />
          {mode !== "outline" && (
            <OptionalColourField
              label="Background"
              value={
                style.background === defaults.background
                  ? undefined
                  : style.background
              }
              fallback={defaults.background}
              onChange={(background) =>
                set({ background: background ?? defaults.background })
              }
            />
          )}
          {glass && (
            <>
              <RangeField
                label="Background opacity"
                unit="%"
                min={0}
                max={100}
                value={style.backgroundOpacity}
                onChange={(backgroundOpacity) => set({ backgroundOpacity })}
              />
              <RangeField
                label="Glass blur"
                unit="px"
                min={0}
                max={40}
                value={style.blur}
                onChange={(blur) => set({ blur })}
              />
            </>
          )}
          <RangeField
            label="Corner radius"
            unit="px"
            min={0}
            max={60}
            value={style.radius}
            onChange={(radius) => set({ radius })}
          />
          <OptionalColourField
            label="Border colour"
            value={
              style.borderColour === defaults.borderColour
                ? undefined
                : style.borderColour
            }
            fallback={defaults.borderColour}
            onChange={(borderColour) =>
              set({ borderColour: borderColour ?? defaults.borderColour })
            }
          />
          <RangeField
            label="Border opacity"
            unit="%"
            min={0}
            max={100}
            value={style.borderOpacity}
            onChange={(borderOpacity) => set({ borderOpacity })}
          />
          <RangeField
            label="Border width"
            unit="px"
            min={0}
            max={6}
            value={style.borderWidth ?? 1}
            onChange={(borderWidth) => set({ borderWidth })}
          />
          <RangeField
            label="Shadow"
            unit="%"
            min={0}
            max={100}
            value={style.shadow}
            onChange={(shadow) => set({ shadow })}
          />
        </details>
      )}

      {tabs && (
        <details className="settings-details">
          <summary>Tabs and panel</summary>
          <SelectField<LinksPanelLayout>
            label="Panel layout"
            value={style.panelLayout ?? "lined"}
            options={[
              { value: "lined", label: "Lined grid" },
              { value: "cards", label: "Cards" },
            ]}
            onChange={(panelLayout) => set({ panelLayout })}
          />
          <RangeField
            label="Tab gap"
            unit="px"
            min={0}
            max={24}
            value={style.tabGap ?? 0}
            onChange={(tabGap) => set({ tabGap })}
          />
          {!plain && (
            <RangeField
              label="Tab tint strength"
              unit="%"
              min={0}
              max={40}
              value={style.tabTint ?? 18}
              onChange={(tabTint) => set({ tabTint })}
            />
          )}
          <RangeField
            label="Panel padding"
            unit="px"
            min={0}
            max={40}
            value={style.panelPadding ?? 22}
            onChange={(panelPadding) => set({ panelPadding })}
          />
          <RangeField
            label="Panel tint strength"
            unit="%"
            min={0}
            max={40}
            value={style.panelTint ?? 14}
            onChange={(panelTint) => set({ panelTint })}
          />
          {glass && (
            <RangeField
              label="Tab and panel opacity"
              unit="%"
              min={0}
              max={100}
              value={
                style.panelOpacity ?? Math.round(style.backgroundOpacity * 0.55)
              }
              onChange={(panelOpacity) => set({ panelOpacity })}
            />
          )}
        </details>
      )}

      <details className="settings-details">
        <summary>Hover effects</summary>
        <OptionalColourField
          label="Accent colour"
          value={style.accent === defaults.accent ? undefined : style.accent}
          fallback={defaults.accent}
          onChange={(accent) => set({ accent: accent ?? defaults.accent })}
        />
        <CheckboxField
          label="Lift on hover"
          checked={style.hoverLift}
          onChange={(hoverLift) => set({ hoverLift })}
        />
        {!plain && (
          <CheckboxField
            label="Glowing border on hover"
            checked={style.hoverGlow}
            onChange={(hoverGlow) => set({ hoverGlow })}
          />
        )}
        {glass && (
          <CheckboxField
            label="Shine on hover"
            checked={style.hoverShine}
            onChange={(hoverShine) => set({ hoverShine })}
          />
        )}
      </details>
      <button
        type="button"
        className="button"
        onClick={() => onChange({ ...glassPreset, mode: style.mode })}
      >
        Reset link details
      </button>
    </>
  );
}
