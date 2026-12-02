import { SearchIcon } from "../../components/Icon";
import { IconButton } from "../../components/IconButton";
import type { Point, Reference } from "../../types";
import { SearchGrid } from "./SearchGrid";
import type { Search } from "./useReferenceSearch";

interface Props {
  search: Search;
  placed: Set<string>;
  onPlace(ref: Reference, from: Point): void;
  onMeasure(id: string, width: number, height: number): void;
  onLoadMore(): void;
  onClose(): void;
}

export function SearchResults({ search, placed, onPlace, onMeasure, onLoadMore, onClose }: Props) {
  const hasResults = search.pages.length > 0;
  const busy = search.status === "loading";
  const failed = search.status === "error";
  const canLoad = search.next !== null && search.status === "ready";

  const count = search.pages.reduce((total, page) => total + page.length, 0);
  const found = `${count} ${count === 1 ? "image" : "images"} found`;
  const feedback = busy
    ? search.image
      ? "Finding similar images…"
      : hasResults
        ? "Loading more images…"
        : "Searching Bing Images…"
    : hasResults
      ? found
      : search.image
        ? "No similar images found."
        : "No images found. Try a different search.";
  const error = search.image
    ? search.imageUnavailable
      ? "Couldn’t read the selected image."
      : "Similar-image search is unavailable."
    : hasResults
      ? "Couldn’t load more images."
      : "Couldn’t load images from Bing.";

  return (
    <aside
      id="search-results"
      aria-label={search.image ? "Similar images" : `Search results for ${search.query}`}
      className="search-panel absolute inset-y-2 right-2 z-40 flex w-(--results-width) flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-float"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        onClose();
      }}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "none";
      }}
      onDrop={(event) => event.preventDefault()}
    >
      <header className="flex h-10 shrink-0 items-center justify-between gap-2 pr-1 pl-3">
        <h2 className="flex min-w-0 items-center gap-1.5 text-sm font-semibold">
          <SearchIcon />
          <span className="truncate tabular-nums">
            {search.image ? "Similar images" : hasResults ? found : "Search results"}
          </span>
        </h2>
        <IconButton icon="close" label="Close search results" onClick={onClose} />
      </header>
      {hasResults && (
        <SearchGrid
          pages={search.image ? [search.pages.flat()] : search.pages}
          placed={placed}
          onPlace={onPlace}
          onMeasure={onMeasure}
          onNearEnd={canLoad ? onLoadMore : undefined}
        />
      )}
      {failed ? (
        <div className="flex shrink-0 items-center justify-center gap-2 px-3 py-3 text-sm text-muted">
          <p role="alert">{error}</p>
          <button
            type="button"
            onClick={onLoadMore}
            className="shrink-0 rounded px-1.5 text-primary-ink hover:bg-skeleton"
          >
            Retry
          </button>
        </div>
      ) : (
        <p
          role="status"
          className={!hasResults || busy ? "shrink-0 px-3 py-3 text-center text-sm text-muted" : "sr-only"}
        >
          {feedback}
        </p>
      )}
      {search.partial && !busy && (
        <p role="status" className="shrink-0 px-3 py-2 text-center text-xs text-muted">
          One image source is unavailable.
        </p>
      )}
    </aside>
  );
}
