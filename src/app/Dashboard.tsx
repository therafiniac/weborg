import { useState } from "react";

import {
  appearanceVars,
  type WidgetSurface,
} from "@/core/appearance/appearance";
import {
  carouselHistoryItem,
  rememberCarouselWidget,
  type CarouselHistory,
} from "@/core/layout/carouselHistory";
import { groupByPosition, type Position } from "@/core/layout/positions";
import { TabWidgetPrivacy } from "@/core/security/TabWidgetPrivacy";
import type { Settings, WidgetInstance } from "@/core/storage/settings";
import { useStorageItem } from "@/core/storage/useStorageItem";
import { getWidget } from "@/widgets";

import WidgetHost from "./WidgetHost";
import "./Dashboard.css";

interface Props {
  settings: Settings;
}

export default function Dashboard({ settings }: Props) {
  const [history] = useStorageItem(carouselHistoryItem);
  if (history === undefined) return null;
  return (
    <TabWidgetPrivacy>
      <DashboardWidgets settings={settings} initialHistory={history} />
    </TabWidgetPrivacy>
  );
}

function DashboardWidgets({
  settings,
  initialHistory,
}: Props & { initialHistory: CarouselHistory }) {
  const [activeWidgets, setActiveWidgets] = useState<CarouselHistory>(() =>
    Object.fromEntries(
      settings.rememberCarouselPositions.map((position) => [
        position,
        initialHistory[position],
      ]),
    ),
  );
  const groups = groupByPosition(settings.widgets);
  // The eye button hides every widget; only the background shows
  if (settings.ui.widgetsHidden) return null;

  return (
    <div className="dashboard" style={appearanceVars(settings.appearance)}>
      {[...groups].map(([position, instances]) => (
        <WidgetSlot
          key={position}
          position={position}
          instances={instances}
          pageSurface={settings.appearance.widgetSurface}
          locked={settings.ui.locked}
          carousel={settings.carouselPositions.includes(position)}
          activeId={activeWidgets[position]}
          onSelect={(id) => {
            setActiveWidgets((current) => ({ ...current, [position]: id }));
            rememberCarouselWidget(position, id).catch((error: unknown) =>
              console.error("Weborg: failed to save carousel selection", error),
            );
          }}
        />
      ))}
    </div>
  );
}

function WidgetSlot({
  position,
  instances,
  pageSurface,
  locked,
  carousel,
  activeId,
  onSelect,
}: {
  position: Position;
  instances: WidgetInstance[];
  pageSurface?: WidgetSurface;
  locked: boolean;
  carousel: boolean;
  activeId?: string;
  onSelect: (id: string) => void;
}) {
  const available = instances.flatMap((instance) => {
    const definition = getWidget(instance.type);
    return definition ? [{ instance, definition }] : [];
  });
  if (available.length === 0) return null;

  const pages = carousel && available.length > 1;
  const current = Math.max(
    0,
    available.findIndex(({ instance }) => instance.id === activeId),
  );

  return (
    <section
      className={`slot slot--${position}`}
      aria-label={`Widgets: ${position.replace("-", " ")}`}
      aria-roledescription={pages ? "carousel" : undefined}
    >
      {available.map(({ instance, definition }, index) => (
        <WidgetHost
          key={instance.id}
          instance={instance}
          definition={definition}
          pageSurface={pageSurface}
          locked={locked}
          hidden={pages && index !== current}
        />
      ))}
      {pages && (
        <div
          className="slot__navigation"
          role="group"
          aria-label="Widget navigation"
        >
          {available.map(({ instance, definition }, index) => (
            <button
              key={instance.id}
              type="button"
              aria-label={`Show ${definition.name} (${index + 1} of ${available.length})`}
              aria-pressed={index === current}
              onClick={() => onSelect(instance.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
