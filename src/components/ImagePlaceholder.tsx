import { Icon } from "./Icon";

export function ImagePlaceholder({ unavailable = false, alt }: { unavailable?: boolean; alt?: string }) {
  return (
    <span
      className="image-placeholder pointer-events-none absolute inset-0 grid place-items-center overflow-hidden"
      data-image-placeholder={unavailable ? "unavailable" : "loading"}
      role={unavailable ? "img" : undefined}
      aria-label={unavailable ? (alt ? `${alt} · Image unavailable` : "Image unavailable") : undefined}
      aria-hidden={unavailable ? undefined : true}
    >
      <span aria-hidden>
        <Icon name="image" size={18} variant="duotone" />
      </span>
    </span>
  );
}
