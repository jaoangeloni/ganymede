import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { ghost } from "../lib/motion";
import { Icon, type IconName } from "./Icon";

export const noticeAction = "press glass-hover h-8 rounded-full px-3 font-medium text-primary";

const NOTICE_MS = 6000;

export function NoticeStack({
  className = "top-2 right-[max(1rem,var(--right))] left-[calc(var(--left)+3.5rem)]",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`pointer-events-none absolute z-50 flex flex-col items-center gap-2 ${className}`}>{children}</div>
  );
}

interface Props {
  icon: IconName;
  onTimeout?: () => void;
  children: ReactNode;
}

export function Notice({ icon, onTimeout, children }: Props) {
  const [held, setHeld] = useState(false);
  const timeout = useEffectEvent(() => onTimeout?.());

  useEffect(() => {
    if (held) return;
    const timer = setTimeout(timeout, NOTICE_MS);
    return () => clearTimeout(timer);
  }, [held]);

  return (
    <div
      ref={ghost}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false);
      }}
      className="group floating-panel pointer-events-auto flex h-11 animate-drop-in items-center rounded-full px-2.25 data-leaving:absolute data-leaving:animate-drop-out"
    >
      <span className="animate-nod">
        <Icon name={icon} size={24} />
      </span>
      <div className="grid animate-unfold grid-cols-[1fr] group-data-leaving:animate-fold">
        <div className="-mr-0.75 flex min-w-0 items-center gap-2 pl-2 whitespace-nowrap">{children}</div>
      </div>
    </div>
  );
}
