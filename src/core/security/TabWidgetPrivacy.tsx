import { createContext, useContext, useState, type ReactNode } from "react";

const RevealedWidgets = createContext<Map<string, string> | null>(null);

/** Keep reveals in this page, including when a widget is unmounted. */
export function TabWidgetPrivacy({ children }: { children: ReactNode }) {
  const [revealed] = useState(() => new Map<string, string>());
  return <RevealedWidgets value={revealed}>{children}</RevealedWidgets>;
}

export function useTabWidgetHidden(widgetId: string, accountId: string) {
  const revealed = useContext(RevealedWidgets);
  const [hidden, setHidden] = useState(
    () => revealed?.get(widgetId) !== accountId,
  );
  return [
    hidden,
    (value: boolean) => {
      if (value) revealed?.delete(widgetId);
      else revealed?.set(widgetId, accountId);
      setHidden(value);
    },
  ] as const;
}
