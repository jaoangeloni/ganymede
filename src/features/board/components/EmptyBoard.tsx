import { Icon } from "../../../components/Icon";
import { MOD } from "../../../lib/platform";

export function EmptyBoard({ onSearch, onImport }: { onSearch(): void; onImport(): void }) {
  return (
    <section
      aria-label="Start this project"
      className="pointer-events-none absolute top-[46%] right-(--right) left-(--left) -translate-y-1/2 px-8 text-center"
    >
      <div className="mx-auto max-w-sm">
        <h2 className="font-display text-3xl leading-none font-semibold tracking-tight">Start with a reference</h2>
        <p className="mt-2 text-sm text-balance text-muted">Drop images here or paste an image or link with {MOD}V.</p>
        <div className="pointer-events-auto mt-6 inline-flex flex-wrap justify-center gap-2">
          <button type="button" onClick={onSearch} className="action-button">
            <Icon name="search" /> Find images
          </button>
          <button
            type="button"
            onClick={onImport}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-control-line bg-surface px-3 text-sm font-medium hover:bg-primary/10"
          >
            <Icon name="image" /> Import files
          </button>
        </div>
      </div>
    </section>
  );
}
