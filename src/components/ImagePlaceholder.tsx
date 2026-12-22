import { Icon } from "./Icon";

export function ImagePlaceholder({ unavailable, alt }: { unavailable: boolean; alt: string }) {
  const label = alt ? `${alt} · Image unavailable` : "Image unavailable";
  return (
    <span
      {...(unavailable ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden"
    >
      <Icon name="image" size={36} />
      {!unavailable && <span className="sheen" />}
    </span>
  );
}
