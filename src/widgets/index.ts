import type { WidgetDefinition } from "@/core/widgets/types";

import { clockWidget } from "./clock";
import { calendarWidget } from "./calendar";
import { greetingWidget } from "./greeting";
import { habiticaWidget } from "./habitica";
import { linksWidget } from "./links";
import { notesWidget } from "./notes";
import { searchWidget } from "./search";
import { textWidget } from "./text";
import { todoistWidget } from "./todoist";
import { weatherWidget } from "./weather";

/**
 * The only list of available widgets. Add new widgets here.
 * The cast erases each widget's Data type; WidgetHost pairs data with its own definition.
 */
export const widgets = [
  clockWidget,
  greetingWidget,
  searchWidget,
  linksWidget,
  notesWidget,
  textWidget,
  todoistWidget,
  habiticaWidget,
  calendarWidget,
  weatherWidget,
].map((widget) => widget as unknown as WidgetDefinition);

export function getWidget(type: string): WidgetDefinition | undefined {
  return widgets.find((widget) => widget.type === type);
}
