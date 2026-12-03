import { type MouseEvent, useState } from "react";
import { flushSync } from "react-dom";
import { Icon } from "../../../components/Icon";
import { reduceMotion } from "../../../lib/platform";

const REVEAL_MS = 560;

export function ThemeToggle() {
  const root = document.documentElement;
  const [theme, setTheme] = useState(root.dataset.theme);

  const toggle = (event: MouseEvent<HTMLButtonElement>) => {
    const next = theme === "dark" ? "light" : "dark";
    const apply = () => {
      root.dataset.theme = next;
      localStorage.setItem("ganymede:theme", next);
      flushSync(() => setTheme(next));
    };
    if (!document.startViewTransition || reduceMotion()) return apply();
    const box = event.currentTarget.getBoundingClientRect();
    const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.dataset.themeFlip = "";
    const transition = document.startViewTransition(apply);
    void transition.ready
      .then(() =>
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          {
            duration: REVEAL_MS,
            easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
            pseudoElement: "::view-transition-new(root)",
          },
        ),
      )
      .catch(() => {});
    void transition.finished.finally(() => delete root.dataset.themeFlip);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Use light theme" : "Use dark theme"}
      data-tooltip={theme === "dark" ? "Light theme" : "Dark theme"}
      className="grid size-7 place-items-center rounded-md transition-[background-color,scale] duration-150 hover:bg-primary/10 active:scale-90"
    >
      <span
        className="transition-[rotate] duration-300 ease-swift"
        style={{ rotate: theme === "dark" ? "180deg" : "0deg" }}
      >
        <Icon name="theme" size={15} />
      </span>
    </button>
  );
}
