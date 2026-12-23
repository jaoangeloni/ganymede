Element.prototype.setPointerCapture = () => {};
Element.prototype.releasePointerCapture = () => {};
await newProject();
const T = async (t, ms) => {
  document.title = "ph " + t;
  await sleep(ms);
};
const out = [];
for (let left = __COUNT__; left > 0; left -= 100) await importFiles(await makeFiles(Math.min(100, left), 640, 427));
await sleep(1500);
await T(__COUNT__ + " a 100%", 1500);
const board = document.querySelector("[data-drop=board]");
const at = (type, x, y, o) =>
  (document.elementFromPoint(x, y) ?? board).dispatchEvent(
    new PointerEvent(type, {
      pointerId: 1,
      clientX: x,
      clientY: y,
      bubbles: true,
      cancelable: true,
      isPrimary: true,
      ...o,
    }),
  );
const frame = () => new Promise(requestAnimationFrame);
const phase = async (label, run) => {
  rec();
  await run();
  const f = __stop();
  out.push(`${label}: ${f.fps} fps p95 ${f.p95} pior ${f.max}`);
  await sleep(500);
};
const pan = async () => {
  at("pointerdown", 700, 400, { button: 1, buttons: 4 });
  for (let i = 1; i <= 90; i++) {
    at("pointermove", 700 + Math.sin(i / 9) * 380, 400 + Math.cos(i / 7) * 230 - 230, { buttons: 4 });
    await frame();
  }
  at("pointerup", 700, 300, { button: 1 });
  await sleep(250);
};
const zoom = async () => {
  for (let i = 0; i < 28; i++) {
    board.dispatchEvent(
      new WheelEvent("wheel", {
        deltaY: i < 14 ? 90 : -90,
        clientX: 700,
        clientY: 400,
        bubbles: true,
        cancelable: true,
      }),
    );
    await sleep(35);
  }
  await sleep(400);
};
const select = async () => {
  at("pointerdown", 330, 780, { button: 0, buttons: 1 });
  for (let i = 1; i <= 50; i++) {
    at("pointermove", 330 + i * 18, 780 - i * 13, { buttons: 1 });
    await frame();
  }
  at("pointerup", 1230, 130, { button: 0 });
  await sleep(200);
};
await phase("pan", pan);
await phase("zoom 1a", zoom);
await phase("zoom 2a", zoom);
await phase("seleção", select);
board.focus();
shortcut("e");
await sleep(1600);
await T("tudo na tela", 1800);
await phase("pan (tudo)", pan);
await phase("seleção (tudo)", select);
await T("fim das fases", 1500);
document.title = "ph fim";
await sleep(500);
return out;
