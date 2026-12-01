import { storage } from "wxt/utils/storage";

import type { Position } from "./positions";

export type CarouselHistory = Partial<Record<Position, string>>;

/** Recent selections are local to this browser. */
export const carouselHistoryItem = storage.defineItem<CarouselHistory>(
  "local:carousel-history",
  { fallback: {} },
);

export async function rememberCarouselWidget(position: Position, id: string) {
  const save = async () => {
    const history = await carouselHistoryItem.getValue();
    await carouselHistoryItem.setValue({ ...history, [position]: id });
  };
  await (navigator.locks?.request("weborg-carousel-history", save) ?? save());
}
