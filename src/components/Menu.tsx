import { type ReactNode, useId, useRef, useState } from "react";
import { Icon, type IconName } from "./Icon";

export function Menu({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState<{ top?: number; bottom?: number; left?: number; right?: number }>({
    left: 0,
  });

  return (
    <>
      <button
        ref={button}
        type="button"
        popoverTarget={id}
        aria-label={label}
        data-tooltip={label}
        className="icon-button grid size-8 shrink-0 place-items-center rounded-md transition-[background-color,scale] duration-150 active:scale-90"
      >
        <Icon name="more" />
      </button>
      <div
        id={id}
        popover="auto"
        onBeforeToggle={(event) => {
          if (event.newState !== "open" || !button.current) return;
          const rect = button.current.getBoundingClientRect();
          const x = rect.left > window.innerWidth / 2 ? { right: window.innerWidth - rect.right } : { left: rect.left };
          setPosition(
            rect.top > window.innerHeight / 2
              ? { bottom: window.innerHeight - rect.top + 4, ...x }
              : { top: rect.bottom + 4, ...x },
          );
        }}
        style={{
          top: "auto",
          right: "auto",
          bottom: "auto",
          left: "auto",
          ...position,
          "--menu-from": position.bottom === undefined ? "-4px" : "4px",
          transformOrigin: `${position.right === undefined ? "left" : "right"} ${position.bottom === undefined ? "top" : "bottom"}`,
        }}
        className="menu-popover pointer-events-auto fixed m-0 max-h-[50vh] max-w-80 min-w-48 overflow-auto rounded-xl border border-line bg-surface p-1 text-fg shadow-float open:animate-menu-in"
      >
        {children}
      </div>
    </>
  );
}

export function MenuItem({ icon, onClick, children }: { icon: IconName; onClick(): void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
        onClick();
      }}
      className="flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-left whitespace-nowrap transition-colors duration-150 hover:bg-primary/10 focus-visible:bg-primary/10 focus-visible:-outline-offset-2"
    >
      <span className="grid size-5 shrink-0 place-items-center">
        <Icon name={icon} size={15} />
      </span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </button>
  );
}
