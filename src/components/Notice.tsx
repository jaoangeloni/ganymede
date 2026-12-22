import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

export const noticeAction = "press glass-hover h-8 rounded-full px-3 font-medium text-primary";

const NOTICE_MS = 6000;

export function NoticeStack({
  className = "top-2 right-[max(1rem,var(--right))] left-[calc(var(--left)+3rem)]",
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
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false);
      }}
      className="floating-panel pointer-events-auto flex h-11 animate-rise-in items-center gap-2 rounded-full pr-1.5 pl-3"
    >
      <span className="animate-pop">
        <Icon name={icon} size={24} />
      </span>
      {children}
    </div>
  );
}
