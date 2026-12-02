import { TextField } from "../../../components/TextField";

export function LayerNameField({
  label,
  name,
  onFinish,
}: {
  label: string;
  name: string;
  onFinish(name: string): void;
}) {
  return (
    <TextField
      compact
      aria-label={label}
      autoFocus
      defaultValue={name}
      maxLength={100}
      onFocus={(event) => event.currentTarget.select()}
      onBlur={(event) => onFinish(event.currentTarget.value)}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== "Escape") return;
        event.preventDefault();
        const input = event.currentTarget;
        const row = input.closest("[data-layer-row]");
        if (event.key === "Escape") input.value = name;
        input.blur();
        requestAnimationFrame(() => row?.querySelector<HTMLButtonElement>("[data-layer-name]")?.focus());
      }}
      className="w-0 flex-1 rounded-none! border-b border-primary-ink/65 bg-transparent! text-sm focus-visible:outline-none"
    />
  );
}
