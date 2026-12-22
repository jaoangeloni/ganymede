import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { ghost } from "../lib/motion";
import type { IconName } from "./Icon";
import { MenuItem, MenuRows } from "./Menu";

export type MenuEntry = { label: string; icon: IconName; hint?: string; onSelect(): void } | "separator";

interface Props {
  x: number;
  y: number;
  entries: MenuEntry[];
  onClose(): void;
}

export function ContextMenu({ x, y, entries, onClose }: Props) {
  const menu = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState({ x, y });

  useLayoutEffect(() => {
    const element = menu.current!;
    element.showPopover();
    const { offsetWidth: width, offsetHeight: height } = element;
    setAt({
      x: x + width > innerWidth - 8 ? x - width : x,
      y: y + height > innerHeight - 8 ? Math.max(8, y - height) : y,
    });
    element.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
  }, [x, y]);

  useLayoutEffect(() => ghost(menu.current), []);

  const close = useEffectEvent(onClose);
  useEffect(() => {
    const outside = (event: PointerEvent) =>
      !(event.target instanceof Node && menu.current?.contains(event.target)) && close();
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      close();
    };
    const blur = () => close();
    window.addEventListener("pointerdown", outside, true);
    window.addEventListener("keydown", escape, true);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("keydown", escape, true);
      window.removeEventListener("blur", blur);
    };
  }, []);

  return (
    <div
      ref={menu}
      popover="manual"
      role="menu"
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        event.preventDefault();
        const items = [...menu.current!.querySelectorAll<HTMLButtonElement>("button")];
        const index = items.findIndex((item) => item === document.activeElement);
        items[(index + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
      }}
      style={{
        top: at.y,
        left: at.x,
        right: "auto",
        bottom: "auto",
        transformOrigin: `${x - at.x}px ${y - at.y}px`,
      }}
      className="floating-panel fixed m-0 min-w-48 animate-menu-in rounded-2xl p-1 text-fg data-leaving:animate-menu-out"
    >
      <MenuRows>
        {entries.map((entry, i) =>
          entry === "separator" ? (
            <div key={i} role="separator" className="mx-2 my-1 h-px bg-line" />
          ) : (
            <MenuItem
              key={entry.label}
              role="menuitem"
              icon={entry.icon}
              hint={entry.hint}
              onClick={() => {
                onClose();
                entry.onSelect();
              }}
            >
              {entry.label}
            </MenuItem>
          ),
        )}
      </MenuRows>
    </div>
  );
}
