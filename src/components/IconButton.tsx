import type { ComponentProps } from "react";
import { Icon, type IconName } from "./Icon";

type Props = Omit<ComponentProps<"button">, "children" | "aria-label"> & {
  icon: IconName;
  label: string;
  size?: number;
  variant?: "duotone";
};

export function IconButton({ icon, label, size = 16, variant, className = "", type = "button", ...props }: Props) {
  return (
    <button
      {...props}
      type={type}
      aria-label={label}
      data-tooltip={label}
      className={`grid size-8 shrink-0 place-items-center rounded-md text-muted transition-[color,background-color,scale] duration-150 hover:bg-skeleton hover:text-fg active:scale-90 disabled:opacity-45 ${className}`}
    >
      <Icon name={icon} size={size} variant={variant} />
    </button>
  );
}
