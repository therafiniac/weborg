import type { WeatherCondition } from "@/core/weather/conditions";

import type { Fill, Theme } from "./background";

const daylight: Record<WeatherCondition, [string, string]> = {
  clear: ["#a2d7f1", "#ffe6aa"],
  partlyCloudy: ["#a6c6de", "#f7e5cf"],
  cloudy: ["#9eaec7", "#dde1ea"],
  fog: ["#b3c2c2", "#e3dfd5"],
  rain: ["#789cbd", "#c3d9e2"],
  snow: ["#a9c3d9", "#f2f8fb"],
  storm: ["#8491af", "#c5bbd8"],
  unknown: ["#a6bbd0", "#dfdfe9"],
};

const evening: Record<WeatherCondition, [string, string]> = {
  clear: ["#171d42", "#3c476d"],
  partlyCloudy: ["#252544", "#514064"],
  cloudy: ["#252c3e", "#535e74"],
  fog: ["#2c333c", "#555e60"],
  rain: ["#18293d", "#365675"],
  snow: ["#24344d", "#596b80"],
  storm: ["#201d38", "#474368"],
  unknown: ["#202539", "#475770"],
};

const darkDaylight: Record<WeatherCondition, [string, string]> = {
  clear: ["#203e62", "#6d5238"],
  partlyCloudy: ["#2a435d", "#645454"],
  cloudy: ["#303a4e", "#5f6778"],
  fog: ["#38474a", "#5e635d"],
  rain: ["#23394e", "#456170"],
  snow: ["#2e455c", "#626e7b"],
  storm: ["#302e49", "#564b64"],
  unknown: ["#2b3d50", "#595c69"],
};

export function weatherGradient(
  condition: WeatherCondition,
  day: boolean,
  theme: Theme,
): Fill {
  const colours = day ? (theme === "light" ? daylight : darkDaylight) : evening;
  const [from, to] = colours[condition];
  return { type: "gradient", from, to, angle: 140 };
}
