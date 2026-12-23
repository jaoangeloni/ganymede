import { open } from "./browser.mjs";
import { readFileSync, writeFileSync } from "node:fs";
const [port, N, where = "100", vars = "base", prof] = process.argv.slice(2);
const page = await open(`http://localhost:${port}`, { size: "1600x900", gpu: true });
const ev = (s) => page.evaluate(s),
  sleep = page.sleep;
const met = async () =>
  Object.fromEntries((await page.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
const mouse = (type, x, y, o = {}) => page.send("Input.dispatchMouseEvent", { type, x, y, ...o });
const phase = async (label, run) => {
  await ev("rec();0");
  const a = await met();
  await run();
  const f = await ev("__stop()"),
    b = await met();
  const k = (n) => (((b[n] - a[n]) * 1000) / f.n).toFixed(1);
  console.log(
    `  ${label.padEnd(9)} ${String(f.fps).padStart(3)} fps  p95 ${String(f.p95).padStart(3)}  pior ${String(f.max).padStart(3)} ms | por quadro: script ${k("ScriptDuration")} estilo ${k("RecalcStyleDuration")} layout ${k("LayoutDuration")} total ${k("TaskDuration")}`,
  );
};
const pan = async () => {
  let x = 900,
    y = 450;
  await mouse("mousePressed", x, y, { button: "middle", buttons: 4, clickCount: 1 });
  for (let i = 1; i <= 70; i++) {
    x = 900 + Math.sin(i / 9) * 380;
    y = 450 + Math.cos(i / 7) * 230 - 230;
    await mouse("mouseMoved", x, y, { button: "middle", buttons: 4 });
    await sleep(12);
  }
};
const drop = async () => {
  await mouse("mouseReleased", 900, 300, { button: "middle", clickCount: 1 });
  await sleep(500);
};
const zoom = async () => {
  for (let i = 0; i < 28; i++) {
    await mouse("mouseWheel", 800, 450, { deltaX: 0, deltaY: i < 14 ? 90 : -90 });
    await sleep(35);
  }
  await sleep(400);
};
const select = async () => {
  await mouse("mousePressed", 330, 860, { button: "left", buttons: 1, clickCount: 1 });
  for (let i = 1; i <= 45; i++) {
    await mouse("mouseMoved", 330 + i * 24, 860 - i * 17, { button: "left", buttons: 1 });
    await sleep(12);
  }
  await mouse("mouseReleased", 1400, 100, { button: "left", clickCount: 1 });
  await sleep(60);
};
try {
  await ev(readFileSync(new URL("page.js", import.meta.url), "utf8") + ";0");
  await ev("newProject()");
  await ev(`makeFiles(${N},640,427).then(importFiles)`);
  await sleep(2200);
  await page.send("Performance.enable");
  if (where === "fit") {
    await ev("shortcut('e')");
    await sleep(1200);
  }
  console.log(`porta ${port} N=${N} ${where}  DOM ${await ev("document.getElementsByTagName('*').length")}`);
  if (prof) {
    await page.send("Profiler.enable");
    await page.send("Profiler.start");
  }
  for (const v of vars.split(",")) {
    console.log("[" + v + "]");
    await ev(`variant("${v}");0`);
    await sleep(1200);
    await phase("pan", pan);
    await phase("soltar", drop);
    if (!/half/.test(v)) {
      await phase("zoom 1a", zoom);
      await phase("zoom 2a", zoom);
    }
    await phase("seleção", select);
    await ev("document.querySelector('[data-drop=board]').focus();0");
    await page.key("Escape");
    await sleep(200);
  }
  if (prof) {
    const { profile } = await page.send("Profiler.stop");
    const self = new Map(),
      dt = profile.timeDeltas,
      byId = new Map(profile.nodes.map((n) => [n.id, n]));
    profile.samples.forEach((s, i) => {
      const n = byId.get(s).callFrame;
      const k = n.functionName + " " + n.url.split("/").pop() + ":" + n.lineNumber + ":" + n.columnNumber;
      self.set(k, (self.get(k) ?? 0) + dt[i] / 1000);
    });
    console.log(
      [...self]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 14)
        .map(([k, v]) => `    ${v.toFixed(0)} ms ${k}`)
        .join("\n"),
    );
  }
  if (page.errors.length) console.log("ERROS", page.errors.slice(0, 2).join("|").slice(0, 300));
} catch (e) {
  console.log("ERRO", e.message.slice(0, 200));
} finally {
  try {
    await page.close();
  } catch {}
  process.exit(0);
}
