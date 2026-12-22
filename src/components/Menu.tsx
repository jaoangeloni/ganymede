import { type ComponentProps, type ReactNode, useId, useRef, useState } from "react";
import { closest } from "../lib/platform";
import { Icon, type IconName } from "./Icon";

export function Menu({
  label,
  trigger = <Icon name="more" />,
  children,
}: {
  label: string;
  trigger?: ReactNode;
  children: ReactNode;
}) {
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
        className="icon-button glass-hover"
      >
        {trigger}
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
        onClick={(event) => {
          if (!closest(event.target, "button")) return;
          button.current?.focus({ preventScroll: true, focusVisible: event.detail === 0 });
          event.currentTarget.hidePopover();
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
        className="menu-popover floating-panel pointer-events-auto fixed m-0 max-h-[50vh] max-w-80 min-w-48 overflow-auto rounded-2xl p-1 text-fg open:animate-menu-in"
      >
        {children}
      </div>
    </>
  );
}

export function MenuItem({
  icon,
  hint,
  children,
  ...props
}: ComponentProps<"button"> & { icon: IconName; hint?: string }) {
  return (
    <button
      type="button"
      {...props}
      className="glass-hover flex h-8 w-full items-center gap-2 rounded-xl px-2 text-left whitespace-nowrap focus-visible:-outline-offset-2"
    >
      <Icon name={icon} size={20} />
      <span className="mr-auto truncate">{children}</span>
      {hint && <kbd className="pl-6 font-sans text-xs text-muted">{hint}</kbd>}
    </button>
  );
}
