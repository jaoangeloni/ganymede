import type { ComponentProps } from "react";
import { Icon, type IconName } from "./Icon";
import { Orbit } from "./Orbit";

type Props = Omit<ComponentProps<"button">, "children" | "aria-label"> & {
  icon: IconName;
  label: string;
  size?: number;
  busy?: boolean;
};

export function IconButton({ icon, label, size = 16, busy, className = "", type = "button", ...props }: Props) {
  return (
    <button
      {...props}
      type={type}
      aria-label={label}
      aria-busy={busy || undefined}
      data-tooltip={label}
      className={`icon-button grid shrink-0 place-items-center rounded-md transition-[background-color,scale,opacity] duration-150 active:scale-90 ${/(^|\s)size-/.test(className) ? "" : "size-8"} ${busy ? "" : "disabled:opacity-45"} ${className}`}
    >
      {busy ? <Orbit size={size + 4} /> : <Icon name={icon} size={size} />}
    </button>
  );
}
