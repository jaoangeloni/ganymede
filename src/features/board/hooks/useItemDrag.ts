import { useEffect, useRef, useState } from "react";
import { createSway } from "../sway";
import type { Reference } from "../../../types";
import { resizeItem, type Corner, type Item } from "../geometry";

export type ItemDrag =
  { kind: "move"; origins: Item[]; pick?: string } | { kind: "resize"; origin: Item; corner: Corner };

type ClientPoint = { clientX: number; clientY: number };

interface Options {
  scale: number;
  refs: Record<string, Reference>;
  onMove(items: Item[]): void;
}

export function useItemDrag({ scale, refs, onMove }: Options) {
  const [sway] = useState(createSway);
  useEffect(() => sway.stop, [sway]);
  const [live, setLive] = useState<Map<string, Item> | null>(null);
  const latest = useRef(live);
  const [grip, setGrip] = useState<ItemDrag["kind"] | null>(null);

  const show = (items: Map<string, Item> | null) => {
    latest.current = items;
    setLive(items);
  };

  const overResults = ({ clientX, clientY }: ClientPoint) =>
    document.getElementById("search-results") &&
    document.elementFromPoint(clientX, clientY)?.closest("#search-results");

  const update = (
    drag: ItemDrag,
    event: ClientPoint & { shiftKey: boolean; altKey: boolean },
    dx: number,
    dy: number,
  ) => {
    setGrip(drag.kind);
    const delta = { x: dx / scale, y: dy / scale };
    if (drag.kind === "resize") {
      const item = resizeItem(drag.origin, drag.corner, delta, event, refs[drag.origin.id]);
      return show(new Map([[item.id, item]]));
    }

    if (overResults(event)) {
      sway.stop();
      return show(null);
    }
    sway.follow(dx);
    show(
      new Map(
        drag.origins.map((item) => [
          item.id,
          { ...item, angle: 0, x: Math.round(item.x + delta.x), y: Math.round(item.y + delta.y) },
        ]),
      ),
    );
  };

  const finish = (
    drag: ItemDrag,
    event: ClientPoint & { type: string; shiftKey: boolean; altKey: boolean },
    dx: number,
    dy: number,
  ) => {
    const changed = latest.current;
    if (event.type === "pointerup" && changed) sway.release();
    else sway.stop();

    show(null);
    setGrip(null);

    if (event.type !== "pointerup") return;
    if (drag.kind === "resize") {
      onMove([resizeItem(drag.origin, drag.corner, { x: dx / scale, y: dy / scale }, event, refs[drag.origin.id])]);
      return;
    }
    if (changed && !overResults(event)) onMove([...changed.values()]);
  };

  return { live, grip, update, finish, sway };
}
