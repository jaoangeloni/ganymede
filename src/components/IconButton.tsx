import type { ComponentProps } from "react";
import { Icon, type IconName } from "./Icon";

type Props = Omit<ComponentProps<"button">, "children" | "aria-label"> & {
  icon: IconName;
  label: string;
  size?: number;
};

export function IconButton({ icon, label, size, className = "", ...props }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      data-tooltip={label}
      {...props}
      className={`icon-button glass-hover ${className}`}
    >
      <Icon name={icon} size={size} />
    </button>
  );
}
