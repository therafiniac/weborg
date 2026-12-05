import { Activity } from "react";

import { displayVars, type WidgetSurface } from "@/core/appearance/appearance";
import type { WidgetInstance } from "@/core/storage/settings";
import { useWidgetData } from "@/core/widgets/data";
import type { WidgetDefinition } from "@/core/widgets/types";
import ErrorBoundary from "@/ui/ErrorBoundary";

interface Props {
  instance: WidgetInstance;
  definition: WidgetDefinition;
  pageSurface?: WidgetSurface;
  locked?: boolean;
  hidden?: boolean;
}

/** Loads a widget's data and isolates it behind an error boundary. */
export default function WidgetHost({
  instance,
  definition,
  pageSurface,
  locked,
  hidden = false,
}: Props) {
  const [data, setData] = useWidgetData(instance.id, definition);
  const { Component } = definition;
  const surface = definition.surface
    ? (instance.display.surface ?? pageSurface)
    : undefined;

  return (
    // Keep the widget's data subscription active while its UI is hidden.
    <Activity mode={hidden ? "hidden" : "visible"}>
      <div
        className="widget"
        data-widget-type={instance.type}
        data-widget-surface={
          definition.surface === "card" ? surface : undefined
        }
        style={displayVars(instance.display)}
      >
        <ErrorBoundary
          fallback={() => (
            <p className="widget__error" role="alert">
              {definition.name} stopped working. Try reloading the page.
            </p>
          )}
        >
          {data !== undefined && (
            <Component
              instance={instance}
              data={data}
              setData={setData}
              locked={locked}
              surface={surface}
            />
          )}
        </ErrorBoundary>
      </div>
    </Activity>
  );
}
