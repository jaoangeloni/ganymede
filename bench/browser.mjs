#!/usr/bin/env node
// Headless Chrome over CDP with no dependencies (Node 22 has fetch and WebSocket).
// Chrome runs in its own memory-capped systemd scope, and close() stops only that scope.
//
// CLI:     node cdp.mjs shot <url> [--out f.png] [--selector css] [--wait-for css] [--size 1440x900] [--max 1000]
//                                  [--eval js] [--dark] [--gpu]
//          prints JSON: { file, width, height, eval, errors }
// Library: const page = await open(url, { size, dark, gpu, args }); see SKILL.md.
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function open(url, { size = "1440x900", dark = false, gpu = false, args = [] } = {}) {
  const [width, height] = size.split("x").map(Number);
  const port = 9300 + Math.floor(Math.random() * 600);
  const unit = `claude-chrome-${process.pid}-${port}`;
  const profile = mkdtempSync(join(tmpdir(), "claude-cdp-"));
  spawn(
    "systemd-run",
    [
      "--user",
      "--scope",
      "--quiet",
      "--collect",
      `--unit=${unit}`,
      "-p",
      "MemoryMax=6G",
      "-p",
      "MemorySwapMax=0",
      "google-chrome",
      "--headless=new",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profile}`,
      `--window-size=${width},${height}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--hide-scrollbars",
      // Headless reports `hover: none`, which drops every rule inside @media (hover: hover), Tailwind's hover: included.
      "--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4",
      // The GPU through ANGLE on EGL, the GL path WebKitGTK composites with.
      ...(gpu ? ["--enable-gpu", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=gl-egl"] : []),
      ...args,
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    try {
      execFileSync("systemctl", ["--user", "stop", `${unit}.scope`], { stdio: "ignore" });
    } catch {}
    rmSync(profile, { recursive: true, force: true });
  };
  process.on("exit", stop);

  let target;
  for (let i = 0; i < 100 && !target; i++) {
    await sleep(100);
    target = await fetch(`http://127.0.0.1:${port}/json`)
      .then((r) => r.json())
      .then(
        (list) => list.find((t) => t.type === "page"),
        () => undefined,
      );
  }
  if (!target) throw new Error("Chrome não abriu a porta de depuração");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => ((ws.onopen = resolve), (ws.onerror = reject)));

  let id = 0;
  const waiting = new Map();
  const listeners = new Map();
  const persist = new Map();
  const errors = [];
  ws.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) return waiting.get(message.id)?.(message);
    if (message.method === "Runtime.exceptionThrown")
      errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
    if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error")
      errors.push(message.params.args.map((a) => a.value ?? a.description).join(" "));
    (persist.get(message.method) ?? (() => {}))(message.params);
    listeners
      .get(message.method)
      ?.splice(0)
      .forEach((resolve) => resolve(message.params));
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const n = ++id;
      waiting.set(n, (message) => {
        waiting.delete(n);
        message.error ? reject(new Error(`${method}: ${message.error.message}`)) : resolve(message.result);
      });
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  const once = (method) => new Promise((resolve) => listeners.set(method, [...(listeners.get(method) ?? []), resolve]));

  const evaluate = async (expression) => {
    const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails)
      throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  };
  const box = (selector) =>
    evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect();
      return r && { x: r.x, y: r.y, width: r.width, height: r.height }; })()`);
  const point = async (target) => {
    if (typeof target !== "string") return target;
    const b = await box(target);
    if (!b) throw new Error(`não achei ${target}`);
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  const mouse = (type, { x, y }, extra = {}) =>
    send("Input.dispatchMouseEvent", { type, x, y, button: "left", ...extra });

  const page = {
    send,
    evaluate,
    box,
    errors,
    unit,
    on: (m, f) => persist.set(m, f),
    sleep,
    width,
    height,
    async goto(next) {
      const loaded = once("Page.loadEventFired");
      await send("Page.navigate", { url: next });
      await loaded;
    },
    async waitFor(selector, timeout = 10000) {
      for (const end = Date.now() + timeout; Date.now() < end; await sleep(100)) if (await box(selector)) return;
      throw new Error(`${selector} não apareceu em ${timeout} ms`);
    },
    async move(target) {
      await mouse("mouseMoved", await point(target));
    },
    async click(target) {
      const at = await point(target);
      await mouse("mouseMoved", at);
      await mouse("mousePressed", at, { clickCount: 1 });
      await mouse("mouseReleased", at, { clickCount: 1 });
    },
    async drag(from, to, steps = 12) {
      const [a, b] = [await point(from), await point(to)];
      await mouse("mouseMoved", a);
      await mouse("mousePressed", a, { clickCount: 1 });
      for (let i = 1; i <= steps; i++) {
        await mouse(
          "mouseMoved",
          { x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps },
          { buttons: 1 },
        );
        await sleep(16);
      }
      await mouse("mouseReleased", b, { clickCount: 1 });
    },
    // Mouse events alone do not hold :hover reliably in headless; this pins it on the element.
    async forceHover(selector, on = true) {
      const { root } = await send("DOM.getDocument", { depth: -1 });
      const { nodeId } = await send("DOM.querySelector", { nodeId: root.nodeId, selector });
      await send("CSS.enable");
      await send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: on ? ["hover"] : [] });
    },
    async key(key, code = key) {
      for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key, code });
    },
    type: (text) => send("Input.insertText", { text }),
    // A crop of the element (or the viewport), scaled down to `max` px wide: a screenshot costs context tokens.
    async shot(file, { selector, max = 1000 } = {}) {
      const clip = selector ? await box(selector) : { x: 0, y: 0, width, height };
      if (!clip) throw new Error(`não achei ${selector}`);
      const scale = Math.min(1, max / clip.width);
      const { data } = await send("Page.captureScreenshot", { format: "png", clip: { ...clip, scale } });
      writeFileSync(file, Buffer.from(data, "base64"));
      return { file, width: Math.round(clip.width * scale), height: Math.round(clip.height * scale) };
    },
    async close() {
      ws.close();
      stop();
    },
  };

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  if (dark) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
  await page.goto(url);
  return page;
}

if (process.argv[1] && realpathSync(process.argv[1]) === import.meta.filename) {
  const [command, url, ...rest] = process.argv.slice(2);
  const flags = {};
  for (let i = 0; i < rest.length; i++)
    flags[rest[i].replace(/^--/, "")] = rest[i + 1]?.startsWith("--") || rest[i + 1] === undefined ? true : rest[++i];
  if (command !== "shot" || !url) {
    console.error(
      "uso: cdp.mjs shot <url> [--out f.png] [--selector css] [--wait-for css] [--size WxH] [--max px] [--eval js] [--dark] [--gpu]",
    );
    process.exit(2);
  }
  const page = await open(url, { size: flags.size, dark: !!flags.dark, gpu: !!flags.gpu });
  try {
    if (flags["wait-for"]) await page.waitFor(flags["wait-for"]);
    else await sleep(800);
    const result = await page.shot(flags.out ?? join(tmpdir(), `shot-${Date.now()}.png`), {
      selector: flags.selector,
      max: Number(flags.max ?? 1000),
    });
    if (flags.eval) result.eval = await page.evaluate(flags.eval);
    console.log(JSON.stringify({ ...result, errors: page.errors }));
  } finally {
    await page.close();
  }
}
