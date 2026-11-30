import { Activity } from "react";

import { displayVars } from "@/core/appearance/appearance";
import type { WidgetInstance } from "@/core/storage/settings";
import { useWidgetData } from "@/core/widgets/data";
import type { WidgetDefinition } from "@/core/widgets/types";
import ErrorBoundary from "@/ui/ErrorBoundary";

interface Props {
  instance: WidgetInstance;
  definition: WidgetDefinition;
  locked?: boolean;
  hidden?: boolean;
}

/** Loads a widget's data and isolates it behind an error boundary. */
export default function WidgetHost({
  instance,
  definition,
  locked,
  hidden = false,
}: Props) {
  const [data, setData] = useWidgetData(instance.id, definition);
  const { Component } = definition;

  return (
    // Keep the widget's data subscription active while its UI is hidden.
    <Activity mode={hidden ? "hidden" : "visible"}>
      <div
        className="widget"
        data-widget-type={instance.type}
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
            />
          )}
        </ErrorBoundary>
      </div>
    </Activity>
  );
}
