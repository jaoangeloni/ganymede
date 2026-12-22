import { useState, type RefObject } from "react";
import { Icon } from "../../components/Icon";
import { Orbit } from "../../components/Orbit";
import { TextField } from "../../components/TextField";
import { MOD } from "../../lib/platform";

interface Props {
  input: RefObject<HTMLInputElement | null>;
  busy: boolean;
  hero: boolean;
  onSearch(query: string): void;
  onClose(): void;
}

export function ReferenceSearch({ input, busy, hero, onSearch, onClose }: Props) {
  const [query, setQuery] = useState("");
  const [circling, setCircling] = useState(false);
  if (busy && !circling) setCircling(true);

  return (
    <form
      role="search"
      aria-label="Find images"
      data-search
      data-hero={hero || undefined}
      data-searching={circling || undefined}
      onAnimationIteration={() => !busy && setCircling(false)}
      className="reference-search window-panel absolute z-30 flex items-center gap-2 rounded-full p-2 pl-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (busy) return;
        if (query.trim()) onSearch(query);
        else input.current?.focus();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        onClose();
      }}
    >
      <Icon name="web" size={24} />
      <TextField
        ref={input}
        type="text"
        enterKeyHint="search"
        aria-label="Search Bing Images"
        placeholder="Search images on the web"
        maxLength={300}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        variant="bare"
        className="flex-1"
      />
      {!query && (
        <kbd className="shrink-0 rounded-md border border-line px-1.5 py-0.5 font-sans text-xs text-muted">{MOD}K</kbd>
      )}
      <button
        type="submit"
        aria-label="Search"
        aria-controls="search-results"
        aria-busy={busy || undefined}
        disabled={busy}
        className={`action-button ${busy ? "w-9" : "w-24"}`}
      >
        <span className={`transition-opacity duration-(--base) ${busy ? "opacity-0" : ""}`}>Search</span>
        {busy && (
          <span className="absolute animate-fade-in">
            <Orbit size={24} />
          </span>
        )}
      </button>
    </form>
  );
}
