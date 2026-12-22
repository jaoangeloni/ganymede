import type { ComponentProps } from "react";

const VARIANTS = {
  field: "h-9 rounded-full bg-surface px-4 inset-ring-1 inset-ring-control-line",
  underline: "h-6 border-b border-primary bg-transparent outline-none",
  bare: "bg-transparent outline-none",
};

export function TextField({
  className = "",
  variant = "field",
  ...props
}: ComponentProps<"input"> & { variant?: keyof typeof VARIANTS }) {
  return (
    <input
      spellCheck={false}
      {...props}
      className={`min-w-0 text-sm text-fg placeholder:text-muted ${VARIANTS[variant]} ${className}`}
    />
  );
}
