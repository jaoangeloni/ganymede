import type { ComponentProps } from "react";

export function TextField({ className = "", compact, ...props }: ComponentProps<"input"> & { compact?: boolean }) {
  return (
    <input
      spellCheck={false}
      {...props}
      className={`min-w-0 rounded-md bg-skeleton text-fg placeholder:text-muted focus-visible:outline-primary-ink ${compact ? "h-6 px-1.5" : "h-9 px-3"} ${className}`}
    />
  );
}
