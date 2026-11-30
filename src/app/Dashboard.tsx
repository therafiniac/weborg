import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

import { appearanceVars } from "@/core/appearance/appearance";
import { groupByPosition, type Position } from "@/core/layout/positions";
import type { Settings, WidgetInstance } from "@/core/storage/settings";
import { getWidget } from "@/widgets";

import WidgetHost from "./WidgetHost";
import "./Dashboard.css";

interface Props {
  settings: Settings;
}

export default function Dashboard({ settings }: Props) {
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
          locked={settings.ui.locked}
          carousel={settings.carouselPositions.includes(position)}
        />
      ))}
    </div>
  );
}

function WidgetSlot({
  position,
  instances,
  locked,
  carousel,
}: {
  position: Position;
  instances: WidgetInstance[];
  locked: boolean;
  carousel: boolean;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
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
  const select = (direction: -1 | 1) => {
    const next = (current + direction + available.length) % available.length;
    setActiveId(available[next]!.instance.id);
  };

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
          <button
            type="button"
            aria-label="Previous widget"
            title="Previous widget"
            onClick={() => select(-1)}
          >
            <ChevronLeft size={16} aria-hidden />
          </button>
          <span className="slot__selection" role="status">
            {available[current]!.definition.name}
            <span className="visually-hidden">
              , {current + 1} of {available.length}
            </span>
          </span>
          <button
            type="button"
            aria-label="Next widget"
            title="Next widget"
            onClick={() => select(1)}
          >
            <ChevronRight size={16} aria-hidden />
          </button>
        </div>
      )}
    </section>
  );
}
