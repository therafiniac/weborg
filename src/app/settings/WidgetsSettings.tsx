import { useState } from "react";

import type { Settings } from "@/core/storage/settings";
import SubTabs from "@/ui/SubTabs";

import PositionLayoutSettings from "./PositionLayoutSettings";
import WidgetList from "./WidgetList";

export default function WidgetsSettings({
  settings,
  onChange,
}: {
  settings: Settings;
  onChange: (settings: Settings) => void;
}) {
  const [tab, setTab] = useState("list");

  return (
    <SubTabs
      label="Widget settings"
      activeId={tab}
      onSelect={setTab}
      tabs={[
        {
          id: "list",
          label: "Your widgets",
          content: <WidgetList settings={settings} onChange={onChange} />,
        },
        {
          id: "position-layout",
          label: "Position layout",
          content: (
            <PositionLayoutSettings settings={settings} onChange={onChange} />
          ),
        },
      ]}
    />
  );
}
