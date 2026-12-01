import type { TodoistConnection } from "./connection";
import { useStorageItem } from "@/core/storage/useStorageItem";
import type { WidgetSettingsProps } from "@/core/widgets/types";
import { CheckboxField, RangeField, SelectField, TextField } from "@/ui/fields";

import type { TodoistData } from ".";
import TodoistAccount from "./TodoistAccount";
import { useLabels, useProjects } from "./useProjects";
import { viewChoices } from "./ViewMenu";
import { decodeView, encodeView, viewName } from "./views";
import { tokenItem } from "./storage";

export default function TodoistSettings({
  data,
  setData,
}: WidgetSettingsProps<TodoistData>) {
  const [token] = useStorageItem(tokenItem);

  return (
    <>
      {token !== undefined && <TodoistAccount connection={token} />}
      {token && <ViewFields token={token} data={data} setData={setData} />}
      <TextField
        label="Default date for new tasks"
        value={data.defaultDue}
        placeholder="No date"
        hint="Used when you add a task without a date, like “today”. Leave empty to add undated tasks to their project."
        onChange={(defaultDue) => setData({ ...data, defaultDue })}
      />
      <CheckboxField
        label="Hide tasks when a new tab opens"
        checked={data.hideOnOpen}
        onChange={(hideOnOpen) => setData({ ...data, hideOnOpen })}
      />
      <RangeField
        label="Tasks shown"
        min={3}
        max={30}
        value={data.maxTasks}
        onChange={(maxTasks) => setData({ ...data, maxTasks })}
      />
      <RangeField
        label="Width"
        unit="px"
        min={240}
        max={640}
        step={20}
        value={data.width}
        onChange={(width) => setData({ ...data, width })}
      />
    </>
  );
}

/** Which view the widget lists, its title, and the custom filter. */
function ViewFields({
  token,
  data,
  setData,
}: {
  token: TodoistConnection;
  data: TodoistData;
  setData: (data: TodoistData) => void;
}) {
  const projects = useProjects(token);
  const labels = useLabels(token);
  const choices = viewChoices(data.view, projects, labels)
    .filter((choice) => choice.view.kind !== "filter")
    .map((choice) => ({
      value: encodeView(choice.view),
      label:
        choice.view.kind === "project"
          ? `Project: ${choice.label}`
          : choice.view.kind === "label"
            ? `Label: ${choice.label}`
            : choice.label,
    }));
  const options = [...choices, { value: "filter", label: "Custom filter" }];
  const value = encodeView(data.view);

  return (
    <>
      <SelectField
        label="View"
        // A project or label not loaded yet still shows as selected
        value={value}
        options={
          options.some((option) => option.value === value)
            ? options
            : [...options, { value, label: viewName(data.view, projects) }]
        }
        onChange={(next) =>
          setData({
            ...data,
            view: decodeView(
              next,
              data.view.kind === "filter" ? data.view.query : "",
            ),
          })
        }
      />
      {data.view.kind === "filter" && (
        <TextField
          label="Filter"
          value={data.view.query}
          placeholder="#Work & !@waiting"
          hint="A Todoist filter query. Leave empty for all tasks."
          onChange={(query) =>
            setData({ ...data, view: { kind: "filter", query } })
          }
        />
      )}
      <TextField
        label="Title"
        value={data.title}
        placeholder={viewName(data.view, projects)}
        hint="Leave empty to use the view's name."
        onChange={(title) => setData({ ...data, title })}
      />
    </>
  );
}
