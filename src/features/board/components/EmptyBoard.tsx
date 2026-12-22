import { Icon } from "../../../components/Icon";
import { Mark } from "../../../components/Mark";
import { ghost } from "../../../lib/motion";

export function EmptyBoard({ onImport }: { onImport(): void }) {
  return (
    <section
      ref={ghost}
      aria-label="Start this project"
      className="pointer-events-none absolute inset-y-0 right-[max(1rem,var(--right))] left-[calc(var(--left)+3rem)] flex flex-col justify-center px-8 text-center data-leaving:animate-title-out"
    >
      <div className="mx-auto max-w-sm">
        <div className="mb-4 flex justify-center">
          <Mark size={80} orbiting />
        </div>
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
