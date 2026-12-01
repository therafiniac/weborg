import {
  TaskPasswordSettings,
  useShowPassword as useTaskPassword,
  type ShowPassword,
} from "@/ui/TaskPasswordSettings";

import type { TodoistData } from ".";
import { todoistPasswordItem } from "./storage";

export function useShowPassword(mode: ShowPassword) {
  return useTaskPassword(mode, todoistPasswordItem);
}

export function ShowPasswordSettings({
  data,
  setData,
}: {
  data: TodoistData;
  setData: (data: TodoistData) => void;
}) {
  return (
    <TaskPasswordSettings
      mode={data.showPassword}
      service="Todoist"
      item={todoistPasswordItem}
      onChange={(showPassword) => setData({ ...data, showPassword })}
    />
  );
}
