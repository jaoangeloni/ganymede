window.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
window.makeFiles = async (count, w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d");
  const files = [];
  for (let i = 0; i < count; i++) {
    const g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, `hsl(${(i * 37) % 360} 70% 55%)`);
    g.addColorStop(1, `hsl(${(i * 71) % 360} 60% 30%)`);
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    for (let k = 0; k < 60; k++) {
      x.fillStyle = `hsl(${(i * 13 + k * 29) % 360} 60% ${20 + (k % 60)}% / .5)`;
      x.fillRect((k * 97 + i * 31) % w, (k * 53 + i * 17) % h, w / 9, h / 11);
    }
    x.fillStyle = "#fff";
    x.font = `${h / 3}px sans-serif`;
    x.fillText(String(i), w / 10, h / 1.6);
    files.push(
      new File([await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85))], `img${i}.jpg`, { type: "image/jpeg" }),
    );
  }
  return files;
};
window.importFiles = async (files) => {
  const native = HTMLInputElement.prototype.click;
  HTMLInputElement.prototype.click = function () {
    if (this.type !== "file") return native.call(this);
    Object.defineProperty(this, "files", { value: files });
    setTimeout(() => this.onchange?.(new Event("change")), 0);
  };
  const before = document.querySelectorAll("[data-pin]").length;
  [...document.querySelectorAll("button")]
    .find((b) => /Import/.test(b.getAttribute("aria-label") || b.textContent))
    .click();
  for (let i = 0; i < 400 && document.querySelectorAll("[data-pin]").length < before + files.length; i++)
    await sleep(100);
  HTMLInputElement.prototype.click = native;
  return document.querySelectorAll("[data-pin]").length;
};
window.newProject = async () => {
  const press = (re) =>
    [...document.querySelectorAll("button")]
      .find((b) => re.test(b.getAttribute("aria-label") || b.textContent))
      .click();
  while (
    ![...document.querySelectorAll("button")].some((b) =>
      /New project/.test(b.getAttribute("aria-label") || b.textContent),
    )
  )
    await sleep(100);
  await sleep(300);
  press(/New project/);
  await sleep(500);
  const f = document.querySelector("dialog input");
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(f, "Teste");
  f.dispatchEvent(new Event("input", { bubbles: true }));
  await sleep(100);
  press(/^Create$/);
  await sleep(900);
};
window.shortcut = (key) => {
  document.querySelector("[data-drop=board]").focus();
  document.activeElement.dispatchEvent(
    new KeyboardEvent("keydown", {
      key,
      code: "Key" + key.toUpperCase(),
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    }),
  );
};
window.scaleNow = () => document.querySelector("[data-pin]").parentElement.style.transform;
window.pinsOf = () =>
  [...document.querySelectorAll("[data-pin]")].map((e) => {
    const [x, y] = e.style.translate.split(" ").map(parseFloat);
    return { e, x, y, w: parseFloat(e.style.width), h: parseFloat(e.style.height) };
  });
window.variant = (name) => {
  let st = document.getElementById("vv");
  st ??= Object.assign(document.head.appendChild(document.createElement("style")), { id: "vv" });
  st.textContent = "";
  cancelAnimationFrame(window.__c);
  document.querySelectorAll("[data-pin]").forEach((e) => (e.style.display = ""));
  const world = document.querySelector("[data-pin]").parentElement,
    camera = world.parentElement;
  let css = "";
  if (/nowc/.test(name)) css += "[data-pin]{will-change:auto!important}";
  if (/step/.test(name)) {
    const s = parseFloat(world.style.transform.slice(6)) * 2,
      z = Math.min(2, 2 ** Math.ceil(Math.log2(s)));
    world.id = "ww";
    css += `#ww{zoom:${z}!important;transform:scale(${s / z})!important}`;
    window.__z = [s, z];
  }
  if (/one/.test(name)) {
    world.id = "ww";
    css += "[data-pin]{will-change:auto!important}#ww{will-change:transform}";
  }
  if (/half/.test(name)) {
    const s = parseFloat(world.style.transform.slice(6)) * 2,
      z = Math.min(2, 2 ** Math.ceil(Math.log2(2 * s)));
    world.id = "ww";
    css += `#ww{zoom:${z}!important;transform:scale(${s / z})!important}`;
  }
  if (/cur/.test(name))
    for (const sheet of document.styleSheets) {
      const drop = (list) => {
        for (let i = list.cssRules.length - 1; i >= 0; i--) {
          const r = list.cssRules[i];
          if (r.selectorText && /cursor-(grab|grabbing)/.test(r.selectorText) && /data-pin|_\\\*/.test(r.selectorText))
            list.deleteRule(i);
          else if (r.cssRules?.length) drop(r);
        }
      };
      drop(sheet);
    }
  st.textContent = css;
  if (/cull/.test(name)) {
    const all = pinsOf();
    let last = "";
    const host = camera.parentElement;
    const run = () => {
      const key = camera.style.translate + world.style.transform;
      if (key !== last) {
        last = key;
        const [cx, cy = 0] = camera.style.translate.split(" ").map(parseFloat);
        const s = parseFloat(world.style.transform.slice(6)) * 2,
          W = innerWidth,
          H = innerHeight,
          m = 200;
        for (const p of all) {
          const x = cx + p.x * s,
            y = cy + p.y * s;
          const on = x + p.w * s > -m && x < W + m && y + p.h * s > -m && y < H + m;
          if (on !== p.on) {
            p.on = on;
            p.e.style.display = on ? "" : "none";
          }
        }
        window.__vis = all.filter((p) => p.on).length;
      }
      window.__c = requestAnimationFrame(run);
    };
    run();
  }
};
window.rec = () => {
  window.__f = [];
  let on = true;
  const tick = (t) => {
    __f.push(t);
    if (on) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  window.__stop = () => {
    on = false;
    const d = __f
      .slice(1)
      .map((t, i) => t - __f[i])
      .sort((a, b) => a - b);
    const sum = d.reduce((a, b) => a + b, 0);
    return {
      n: d.length,
      fps: Math.round((1000 * d.length) / sum),
      p95: Math.round(d[Math.floor(0.95 * (d.length - 1))]),
      max: Math.round(d.at(-1)),
    };
  };
};
