import { type ReactNode, useId, useRef, useState } from "react";
import { Icon, type IconName } from "./Icon";

export function Menu({ label, value, children }: { label: string; value?: string; children: ReactNode }) {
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
        className={`rounded-md transition-[background-color,scale] duration-150 hover:bg-primary/10 active:scale-95 ${value ? "flex h-7 min-w-0 items-center gap-1 px-1.5 text-left text-xs font-medium text-fg" : "grid size-8 shrink-0 place-items-center"}`}
      >
        {value ? (
          <>
            <span className="flex-1 truncate">{value}</span>
            <Icon name="down" size={13} />
          </>
        ) : (
          <Icon name="more" size={14} />
        )}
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
        className="pointer-events-auto fixed m-0 max-h-[50vh] max-w-80 min-w-44 overflow-auto rounded-xl border border-line bg-surface p-1 text-fg shadow-float open:animate-menu-in"
      >
        {children}
      </div>
    </>
  );
}

export function MenuItem({
  icon,
  selected,
  onClick,
  children,
}: {
  icon?: IconName;
  selected?: boolean;
  onClick(): void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={(event) => {
        event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
        onClick();
      }}
      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left whitespace-nowrap transition-colors duration-100 hover:bg-primary/10"
    >
      {icon && <Icon name={icon} size={15} />}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {selected && <Icon name="check" size={14} />}
    </button>
  );
}
