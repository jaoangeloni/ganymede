import { Icon } from "../../../components/Icon";

export function EmptyBoard({ onImport }: { onImport(): void }) {
  return (
    <section
      aria-label="Start this project"
      className="pointer-events-none absolute inset-y-0 right-[max(1rem,var(--right))] left-[calc(var(--left)+3rem)] flex flex-col justify-center px-8 text-center"
    >
      <div className="mx-auto max-w-sm">
        <img
          src={new URL("../../../assets/mark.svg", import.meta.url).href}
          width={80}
          height={80}
          alt=""
          draggable={false}
          className="mx-auto mb-4 block"
        />
        <h2 className="font-display text-4xl leading-none font-semibold tracking-tight">Start with a reference</h2>
        <button
          type="button"
          onClick={onImport}
          data-variant="outline"
          className="action-button pointer-events-auto mt-32"
        >
          <Icon name="image" size={20} /> Import files
        </button>
      </div>
    </section>
  );
}
