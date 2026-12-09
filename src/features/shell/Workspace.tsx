import { useEffect, useMemo, useRef, useState, type Dispatch, type ReactNode } from "react";
import { Board, type BoardActions } from "../board/Board";
import { boardItems } from "../board/geometry";
import { SearchResults } from "../search/SearchResults";
import { useReferenceSearch } from "../search/useReferenceSearch";
import { Preview } from "./Preview";
import { Layers } from "./sidebar/Layers";
import { Sidebar } from "./sidebar/Sidebar";
import { IconButton } from "../../components/IconButton";
import { Notice } from "../../components/Notice";
import { transferredImages } from "../../lib/images";
import { morph } from "../../lib/platform";
import type { Action } from "../../state";
import type { Library, Reference, Space } from "../../types";

interface Props {
  library: Library;
  space: Space;
  dispatch: Dispatch<Action>;
  notice: ReactNode;
  onProjects(): void;
}

export function Workspace({ library, space, dispatch, notice, onProjects }: Props) {
  const [sidebar, setSidebar] = useState(() => localStorage.getItem("ganymede:sidebar") !== "closed");
  const { search, measure, run, runSimilar, loadMore, clear } = useReferenceSearch();
  const board = useRef<BoardActions>(null);
  const [selection, setSelection] = useState<string[]>([]);
  const [preview, setPreview] = useState<{ refs: Reference[]; index: number } | null>(null);
  const [importFailed, setImportFailed] = useState(0);

  const spaceId = space.id;
  const { pins, notes, shapes, order, folders } = space.board;
  const scene = useMemo(
    () => boardItems({ pins, notes, shapes, order }, library.refs),
    [pins, notes, shapes, order, library.refs],
  );
  useEffect(() => board.current?.focusCanvas(), []);

  const paperOf = (id: string) => document.querySelector(`[data-pin="${CSS.escape(id)}"] > div`);
  const previewImage = () => document.querySelector(".reference-preview [data-image]");
  const openPreview = (refs: Reference[], id: string) => {
    const index = refs.findIndex((ref) => ref.id === id);
    if (index >= 0) morph(() => setPreview({ refs, index }), paperOf(id), previewImage);
  };
  const closePreview = () => {
    const shown = preview?.refs[preview.index];
    morph(
      () => setPreview(null),
      previewImage(),
      () => shown && paperOf(shown.id),
    );
  };
  const readImages = (data: DataTransfer) => {
    const searchRefs = search?.pages.flat() ?? [];
    return transferredImages(data, (id) => searchRefs.find((ref) => ref.id === id) ?? library.refs[id]);
  };

  return (
    <main
      data-page
      className="relative min-h-0 flex-1 overflow-hidden bg-bg"
      style={{ "--left": sidebar ? "264px" : "74px", "--right": search ? "calc(var(--results-width) + 1rem)" : "0px" }}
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
        similarBusy={search?.status === "loading" ? search.image?.id : undefined}
        onSearch={(query) => void run(query)}
        onSearchSimilar={(image) => void runSimilar(image)}
        readImages={readImages}
        onImportError={setImportFailed}
        notices={
          <>
            {notice}
            {importFailed > 0 && (
              <Notice onTimeout={() => setImportFailed(0)}>
                <span role="alert">
                  {importFailed === 1 ? "Couldn’t import one image" : `Couldn’t import ${importFailed} images`}
                </span>
                <IconButton icon="close" label="Dismiss" onClick={() => setImportFailed(0)} />
              </Notice>
            )}
          </>
        }
      />

      <Sidebar
        name={space.name}
        collapsed={!sidebar}
        onRename={(name) => dispatch({ type: "space-renamed", id: spaceId, name })}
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
          onRemoveItems={(ids) => board.current?.removeItems(ids)}
        />
      </Sidebar>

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

      {preview && (
        <Preview {...preview} onIndex={(index) => setPreview({ ...preview, index })} onClose={closePreview} />
      )}
    </main>
  );
}
