const { scatterPins, boardItems } = await import(
  new URL("..", import.meta.url).pathname + "/src/features/board/geometry.ts"
);
const ref = (i: number) => ({
  id: `r${i}`,
  source: "bing",
  imageUrl: "",
  thumbUrl: "",
  sourceUrl: "",
  width: i % 3 ? 1200 : 800,
  height: i % 3 ? 800 : 1100,
});
const refs: any = {};
let pins: any[] = [];
const marks: string[] = [];
const at = { x: 13, y: 7 };
for (let round = 0; round < 120; round++) {
  const batch = Array.from({ length: 10 }, (_, i) => ref(round * 10 + i));
  for (const r of batch) refs[r.id] = r;
  const { items } = boardItems({ pins, notes: [], shapes: [], order: [] } as any, refs);
  const t = performance.now();
  const next = scatterPins(batch as any, at, items);
  const ms = performance.now() - t;
  pins = [...pins, ...next];
  if ([9, 29, 49, 119].includes(round)) marks.push(`${(round + 1) * 10}: ${ms.toFixed(1)}ms`);
}
console.log(marks.join("  "), "| hash", Bun.hash(JSON.stringify(pins)).toString(16));
