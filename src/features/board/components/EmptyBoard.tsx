import { Icon } from "../../../components/Icon";

export function EmptyBoard({ onSearch, onImport }: { onSearch(): void; onImport(): void }) {
  return (
    <section
      aria-label="Start this project"
      className="pointer-events-none absolute inset-y-0 right-[max(1rem,var(--right))] left-[calc(var(--left)+3rem)] flex flex-col justify-center px-8 pb-16 text-center"
    >
      <div className="mx-auto max-w-sm">
        <img
          src={new URL("../../../assets/mark.svg", import.meta.url).href}
          width={80}
          height={80}
          alt=""
          draggable={false}
          className="mx-auto mb-6 block"
        />
        <h2 className="font-display text-4xl leading-none font-semibold tracking-tight">Start with a reference</h2>
        <p className="mt-2 text-sm text-balance text-muted">Drop, paste or find images</p>
        <div className="pointer-events-auto mt-6 inline-flex flex-wrap justify-center gap-2">
          <button type="button" onClick={onSearch} className="action-button">
            <Icon name="catalog" size={24} /> Find images
          </button>
          <button type="button" onClick={onImport} data-variant="outline" className="action-button">
            <Icon name="image" size={19} /> Import files
          </button>
        </div>
      </div>
    </section>
  );
}
