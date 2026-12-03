import type { ComponentProps } from "react";
import { Icon, type IconName } from "./Icon";

type Props = Omit<ComponentProps<"button">, "children" | "aria-label"> & {
  icon: IconName;
  label: string;
  size?: number;
};

export function IconButton({ icon, label, size = 16, className = "", type = "button", ...props }: Props) {
  return (
    <button
      {...props}
      type={type}
      aria-label={label}
      data-tooltip={label}
      className={`icon-button grid size-8 shrink-0 place-items-center rounded-md transition-[background-color,scale] duration-150 active:scale-90 disabled:opacity-45 ${className}`}
    >
      <Icon name={icon} size={size} />
    </button>
  );
}
