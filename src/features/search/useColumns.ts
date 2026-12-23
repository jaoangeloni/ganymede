import { useState } from "react";
import type { Reference } from "../../types";
import { pinHeight } from "../board/pins";

const TYPICAL_WIDTH = 180;
const GAP = 12;

const heightOf = (ref: Reference) => pinHeight(TYPICAL_WIDTH, ref) + GAP;

export function useColumns(refs: Reference[]) {
  const [layout, setLayout] = useState({ count: 0, columns: new Map<string, number>() });
  if (layout.count !== refs.length) setLayout({ count: refs.length, columns: balance(refs, layout.columns) });
  return [0, 1].map((column) => refs.filter(({ id }) => layout.columns.get(id) === column));
}

function balance(refs: Reference[], known: Map<string, number>) {
  const columns = new Map(known);
  const heights = [0, 0];
  for (const ref of refs) {
    const column = columns.get(ref.id) ?? Number(heights[1] < heights[0]);
    columns.set(ref.id, column);
    heights[column] += heightOf(ref);
  }

  const taller = Number(heights[1] > heights[0]);
  let excess = heights[taller] - heights[1 - taller];
  for (const ref of [...refs].reverse()) {
    if (columns.get(ref.id) !== taller) continue;
    if (heightOf(ref) >= excess) break;
    columns.set(ref.id, 1 - taller);
    excess -= 2 * heightOf(ref);
  }
  return columns;
}
