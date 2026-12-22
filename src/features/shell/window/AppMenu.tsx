import { useState } from "react";
import { flushSync } from "react-dom";
import { Menu, MenuItem } from "../../../components/Menu";
import { openExternal } from "../../../lib/api";
import { reduceMotion } from "../../../lib/platform";

const REVEAL_MS = 560;
const LOGO = { x: 24, y: 20 };

export function AppMenu() {
  const root = document.documentElement;
  const [theme, setTheme] = useState(root.dataset.theme);
  const next = theme === "dark" ? "light" : "dark";

  function switchTheme() {
    const apply = () => {
      root.dataset.theme = next;
      localStorage.setItem("ganymede:theme", next);
      flushSync(() => setTheme(next));
    };
    if (!document.startViewTransition || reduceMotion()) return apply();
    const at = `${LOGO.x}px ${LOGO.y}px`;
    const radius = Math.hypot(innerWidth - LOGO.x, innerHeight - LOGO.y);
    root.dataset.themeFlip = "";
    const transition = document.startViewTransition(apply);
    void transition.ready
      .then(() =>
        root.animate(
          { clipPath: [`circle(0px at ${at})`, `circle(${radius}px at ${at})`] },
          {
            duration: REVEAL_MS,
            easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
            pseudoElement: "::view-transition-new(root)",
          },
        ),
      )
      .catch(() => {});
    void transition.finished.finally(() => delete root.dataset.themeFlip);
  }

  return (
    <Menu
      label="Ganymede"
      trigger={
        <img
          src={new URL("../../../assets/mark.svg", import.meta.url).href}
          width={24}
          height={24}
          alt=""
          draggable={false}
        />
      }
    >
      <MenuItem icon={next === "light" ? "sun" : "moon"} onClick={switchTheme}>
        {next === "light" ? "Light theme" : "Dark theme"}
      </MenuItem>
      <MenuItem icon="external" onClick={() => openExternal("https://github.com/jaoangeloni/ganymede")}>
        View on GitHub
      </MenuItem>
    </Menu>
  );
}
