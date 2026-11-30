import { formatDateParts, formatTimeParts } from "@/core/time/format";
import { useTime } from "@/core/time/useTime";
import type { WidgetProps } from "@/core/widgets/types";

import type { ClockData } from ".";
import { clockPartSize } from "./sizes";
import "./Clock.css";

export default function Clock({ data }: WidgetProps<ClockData>) {
  const now = useTime(data.showSeconds ? "second" : "minute");
  const renderParts = (parts: Intl.DateTimeFormatPart[]) =>
    parts.map(({ type, value }, index) => (
      <span
        key={`${type}-${index}`}
        data-clock-part={type === "literal" ? undefined : type}
        style={{
          fontSize: `${clockPartSize(data.partSizes, type === "literal" ? (parts[index - 1]?.type ?? type) : type)}%`,
        }}
      >
        {value}
      </span>
    ));

  return (
    <div className="clock">
      <time className="clock__time" dateTime={now.toISOString()}>
        {renderParts(formatTimeParts(now, data))}
      </time>
      {data.showDate && (
        <p className="clock__date">
          {renderParts(formatDateParts(now, data.timeZone))}
        </p>
      )}
    </div>
  );
}
