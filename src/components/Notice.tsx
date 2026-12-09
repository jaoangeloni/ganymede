import { useEffect, useEffectEvent, useState, type ReactNode } from "react";

export const noticeAction = "press h-8 rounded-md px-2.5 font-medium text-primary-ink hover:bg-primary/10";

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

export function Notice({ onTimeout, children }: { onTimeout?: () => void; children: ReactNode }) {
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
      className="pointer-events-auto flex h-11 animate-rise-in items-center gap-1.5 rounded-lg border border-line bg-surface pr-1.5 pl-3.5 shadow-float"
    >
      {children}
    </div>
  );
}
