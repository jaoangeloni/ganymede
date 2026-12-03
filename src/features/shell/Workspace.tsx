import { useEffect, useMemo, useRef, useState, type Dispatch } from "react";
import { Icon } from "../../components/Icon";
import { TextField } from "../../components/TextField";
import { Board, type BoardActions } from "../board/Board";
import { boardItems } from "../board/geometry";
import { SearchResults } from "../search/SearchResults";
import { Preview } from "../preview/Preview";
import { useReferenceSearch } from "../search/useReferenceSearch";
import { Layers } from "./sidebar/Layers";
import { Sidebar } from "./sidebar/Sidebar";
import { transferredImages } from "../../lib/images";
import type { Action } from "../../state";
import type { Library, Reference, Space } from "../../types";

interface Props {
  library: Library;
  space: Space;
  dispatch: Dispatch<Action>;
  renameInitially: boolean;
  onProjects(): void;
}

export function Workspace({ library, space, dispatch, renameInitially, onProjects }: Props) {
  const [sidebar, setSidebar] = useState(() => localStorage.getItem("ganymede:sidebar") !== "closed");
  const { search, measure, run, runSimilar, loadMore, clear } = useReferenceSearch();
  const board = useRef<BoardActions>(null);
  const [selection, setSelection] = useState<string[]>([]);
  const [renaming, setRenaming] = useState(renameInitially);
  const [preview, setPreview] = useState<{ refs: Reference[]; index: number } | null>(null);
  const [importFailed, setImportFailed] = useState(0);
  const spaceId = space.id;
  const { pins, notes, shapes, order, folders } = space.board;
  const scene = useMemo(
    () => boardItems({ pins, notes, shapes, order }, library.refs),
    [pins, notes, shapes, order, library.refs],
  );
  const searchRefs = search?.pages.flat() ?? [];

  useEffect(() => {
    if (!renameInitially) board.current?.focusCanvas();
  }, [renameInitially]);

  const openPreview = (refs: Reference[], id: string) => {
    const index = refs.findIndex((ref) => ref.id === id);
    if (index >= 0) setPreview({ refs, index });
  };
  const readImages = (data: DataTransfer) =>
    transferredImages(data, (id) => searchRefs.find((ref) => ref.id === id) ?? library.refs[id]);

  return (
    <main
      className="relative min-h-0 flex-1 overflow-hidden bg-bg"
      style={{ "--left": sidebar ? "264px" : "72px", "--right": search ? "calc(var(--results-width) + 1rem)" : "0px" }}
    >
      <Board
        ref={board}
        space={space}
        refs={library.refs}
        scene={scene}
        selection={selection}
        setSelection={setSelection}
        dispatch={dispatch}
        inactive={Boolean(preview)}
        onPreview={(ids, id) =>
          openPreview(
            ids.flatMap((refId) => library.refs[refId] ?? []),
            id,
          )
        }
        searchBusy={!search?.image && search?.status === "loading" && !search.pages.length}
        onSearch={(query) => void run(query)}
        onSearchSimilar={(image) => void runSimilar(image)}
        readImages={readImages}
        onImportError={setImportFailed}
      />

      <Sidebar
        collapsed={!sidebar}
        onProjects={onProjects}
        onCollapse={() => {
          localStorage.setItem("ganymede:sidebar", sidebar ? "closed" : "open");
          setSidebar(!sidebar);
        }}
      >
        <Layers
          key={spaceId}
          items={[...scene.stack].reverse().flatMap((id) => scene.byId.get(id) ?? [])}
          folders={folders ?? []}
          refs={library.refs}
          selection={selection}
          setSelection={setSelection}
          dispatch={dispatch}
          onRemoveItem={(id) => board.current?.removeItems([id])}
        />
      </Sidebar>

      <header className="absolute top-2 left-(--left) z-30 transition-[left] duration-230 ease-swift">
        <div className="workspace-title pointer-events-auto flex min-w-0 items-center gap-1 rounded-lg bg-surface p-1 pl-2.5">
          <Icon name="project" />
          {renaming ? (
            <TextField
              key={spaceId}
              autoFocus
              aria-label="Project name"
              defaultValue={space.name}
              maxLength={100}
              onFocus={(event) => event.currentTarget.select()}
              onBlur={(event) => {
                dispatch({ type: "space-renamed", id: spaceId, name: event.currentTarget.value });
                setRenaming(false);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
                if (event.key === "Escape") setRenaming(false);
              }}
              className="h-8 w-48 px-2"
            />
          ) : (
            <h1 className="min-w-0">
              <button
                type="button"
                data-tooltip="Rename project"
                onClick={() => setRenaming(true)}
                className="block max-w-70 truncate rounded-md px-2 py-1 font-medium hover:bg-skeleton"
              >
                {space.name}
              </button>
            </h1>
          )}
        </div>
      </header>

      {search && (
        <SearchResults
          key={search.image?.id ?? search.query}
          search={search}
          placed={new Set(space.board.pins.map((pin) => pin.refId))}
          onLoadMore={loadMore}
          onPlace={(ref, from) => board.current?.placeReference(ref, from)}
          onMeasure={measure}
          onClose={() => {
            clear();
            if (search.image) board.current?.focusCanvas();
            else board.current?.focusSearch();
          }}
        />
      )}

      {importFailed > 0 && (
        <div
          role="alert"
          className="absolute right-3 bottom-3 z-40 flex items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2 shadow-float"
        >
          {importFailed === 1 ? "Couldn’t import one image." : `Couldn’t import ${importFailed} images.`}
          <button
            type="button"
            className="rounded-md px-2 py-1 text-primary-ink hover:bg-skeleton"
            onClick={() => setImportFailed(0)}
          >
            Dismiss
          </button>
        </div>
      )}
      {preview && (
        <Preview {...preview} onIndex={(index) => setPreview({ ...preview, index })} onClose={() => setPreview(null)} />
      )}
    </main>
  );
}
