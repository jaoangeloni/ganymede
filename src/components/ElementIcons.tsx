import { Icon } from "./Icon";

export function ElementIcons({ size, className = "" }: { size: number; className?: string }) {
  return (
    <span aria-hidden className={`flex justify-center ${className}`} style={{ gap: size / 3 }}>
      <Icon name="note" size={size} />
      <Icon name="image" size={size} />
      <Icon name="rectangle" size={size} />
    </span>
  );
}
