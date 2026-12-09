import { useState, type RefObject } from "react";
import { SearchIcon } from "../../components/Icon";
import { IconButton } from "../../components/IconButton";
import { TextField } from "../../components/TextField";
import { MOD } from "../../lib/platform";

interface Props {
  input: RefObject<HTMLInputElement | null>;
  busy: boolean;
  onSearch(query: string): void;
  onClose(): void;
}

export function ReferenceSearch({ input, busy, onSearch, onClose }: Props) {
  const [query, setQuery] = useState("");

  return (
    <form
      role="search"
      aria-label="Find images"
      data-search
      className="reference-search absolute bottom-2 z-30 flex items-center gap-1.5 rounded-xl bg-surface p-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        if (query.trim() && !busy) onSearch(query);
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        onClose();
      }}
    >
      <SearchIcon />
      <TextField
        ref={input}
        type="text"
        enterKeyHint="search"
        aria-label="Search Bing Images"
        placeholder="Find images…"
        maxLength={300}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        variant="bare"
        className="flex-1"
      />
      {!query && (
        <kbd className="mr-0.5 hidden shrink-0 rounded border border-line px-1.5 py-0.5 font-sans text-xs text-muted sm:block">
          {MOD}K
        </kbd>
      )}
      <IconButton
        type="submit"
        icon="enter"
        label="Find images"
        aria-controls="search-results"
        busy={busy}
        className="bg-primary enabled:hover:bg-primary-hover disabled:bg-skeleton"
        disabled={busy || !query.trim()}
      />
    </form>
  );
}
