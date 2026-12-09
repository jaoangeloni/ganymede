import {
  type Dispatch,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
  type SetStateAction,
} from "react";
import { ContextMenu } from "../../components/ContextMenu";
import { SearchIcon } from "../../components/Icon";
import { Toolbar, type Tool, viewShortcut } from "./components/Toolbar";
import { ReferenceSearch } from "../search/ReferenceSearch";
import type { ImageImport } from "../../lib/images";
import { isReferenceDrag } from "../../lib/drag";
import { isTauri } from "../../lib/api";
import { newId } from "../../lib/library";
import { dotGrid, fitBounds, MAX_SCALE, visibleArea, zoomAt } from "./camera";
import { closest, reduceMotion } from "../../lib/platform";
import { Orbit } from "../../components/Orbit";
import type { Action } from "../../state";
import type { Box, Point, Reference, Space, Viewport } from "../../types";
import { usePanZoom } from "./hooks/usePanZoom";
import { useBoardGestures } from "./hooks/useBoardGestures";
import { useBoardKeys } from "./hooks/useBoardKeys";
import { NOTE, type Restack, restack } from "./pins";
import { useBoardMenu } from "./hooks/useBoardMenu";
import { useBoardItems } from "./hooks/useBoardItems";
import { useBoardImport } from "./hooks/useBoardImport";
import { RemovalNotice } from "./components/BoardFeedback";
import { NoticeStack } from "../../components/Notice";
import { BoardScene, type ReferenceArrival } from "./components/BoardScene";
import { EmptyBoard } from "./components/EmptyBoard";
import { NoteTools, ShapeTools } from "./components/ItemTools";
import { boardItems, extentOf } from "./geometry";

const BOARD_TOOLS = [
  { id: "select", icon: "cursor", label: "Select", keys: "V" },
  { id: "note", icon: "note", label: "Note", keys: "N" },
  { id: "shape", icon: "rectangle", label: "Rectangle", keys: "R" },
] as const satisfies { id: Tool; icon: string; label: string; keys: string }[];
const LAYER_KEYS: Record<string, Restack> = { "]": "forward", "[": "backward", "}": "front", "{": "back" };
const CANVAS_CONTROLS = "[data-search], [role=toolbar]";

export interface BoardActions {
  placeReference(ref: Reference, from: Point): void;
  focusSearch(): void;
  focusCanvas(): void;
  removeItems(ids: string[]): void;
}

interface Props {
  ref: Ref<BoardActions>;
  space: Space;
  refs: Record<string, Reference>;
  scene: ReturnType<typeof boardItems>;
  selection: string[];
  setSelection: Dispatch<SetStateAction<string[]>>;
  dispatch: Dispatch<Action>;
  inactive: boolean;
  onPreview(refIds: string[], refId: string): void;
  searchBusy: boolean;
  similarBusy?: string;
  onSearch(query: string): void;
  onSearchSimilar(image: Reference): void;
  readImages(data: DataTransfer): Promise<ImageImport> | null;
  onImportError(count: number): void;
  notices: ReactNode;
}

export function Board({
  ref,
  space,
  refs,
  scene,
  selection,
  setSelection,
  dispatch,
  inactive,
  onPreview,
  searchBusy,
  similarBusy,
  onSearch,
  onSearchSimilar,
  readImages,
  onImportError,
  notices,
}: Props) {
  const surface = useRef<HTMLDivElement>(null);
  const camera = usePanZoom(surface, space.board.viewport, (viewport: Viewport) =>
    dispatch({ type: "board-viewport-changed", viewport }),
  );
  const view = camera.view;

  useEffect(() => {
    const inside = zoomAt(space.board.viewport, { x: 0, y: 0 }, 1);
    if (inside !== space.board.viewport) dispatch({ type: "board-viewport-changed", viewport: inside });
  }, [space.board.viewport, dispatch]);

  const edits = useBoardItems(space.board, refs, dispatch);
  const [tool, setTool] = useState<Tool>("select");
  const [dropping, setDropping] = useState(false);
  const [arrival, setArrival] = useState<ReferenceArrival | null>(null);
  const [quietRemoval, setQuietRemoval] = useState<string>();
  const searchInput = useRef<HTMLInputElement>(null);

  const finishArrival = useCallback((finished: ReferenceArrival) => {
    setArrival((current) => (current === finished ? null : current));
  }, []);
  const measureImage = useCallback(
    (id: string, width: number, height: number) => {
      dispatch({ type: "ref-sized", id, width, height });
    },
    [dispatch],
  );
  const focusCanvas = () => surface.current?.focus({ preventScroll: true });
  const focusSearch = () => searchInput.current?.focus({ preventScroll: true });
  const chooseTool = (next: Tool) => {
    setTool(next);
    focusCanvas();
  };

  const { items, stack, stacking, byId } = scene;
  const itemOf = (id: string) => byId.get(id);
  const links = space.board.links ?? [];
  const linked = new Set(links.flatMap(({ from, to }) => [from, to]));

  const remove = (ids: string[]) => {
    setSelection((current) => current.filter((id) => !ids.includes(id)));
    const papers = reduceMotion()
      ? []
      : ids.flatMap((id) => surface.current?.querySelector(`[data-pin="${CSS.escape(id)}"] > div`) ?? []);
    if (!papers.length) return edits.remove(ids);
    const leaving = papers.map(
      (paper) =>
        paper.animate({ opacity: [1, 0], scale: [1, 0.92] }, { duration: 160, easing: "ease-in", fill: "forwards" })
          .finished,
    );
    void Promise.allSettled(leaving).then(() => edits.remove(ids));
  };

  const reorder = (ids: string[], how: Restack) => {
    const picked = ids.filter((id) => stacking.has(id));
    if (picked.length) dispatch({ type: "board-reordered", order: restack(stack, picked, how) });
  };

  const spaceHeld = useBoardKeys({
    inactive,
    onTool: chooseTool,
    onShortcut: (key) => shortcut(key),
    onSearch: focusSearch,
    onAction: (key) => {
      if (key === "l") return connectSelection(selection);
      const item = selection.length === 1 ? itemOf(selection[0]) : undefined;
      if (key !== "enter" || item?.kind !== "note") return false;
      edits.edit(item.id);
      return true;
    },
    onEscape: () => {
      setSelection([]);
      chooseTool("select");
    },
    onDelete: () => {
      if (selection.length) remove(selection);
    },
  });

  const addNote = (center: Point) => {
    setSelection([edits.addNote(center)]);
    setTool("select");
  };
  const addShape = (box: Box) => {
    setSelection([edits.addShape(box)]);
    setTool("select");
  };
  const { selectItem, live, grip, panning, holdingItem, marquee, linking, aim, draft, pointer, worldOf, handlers } =
    useBoardGestures({
      surface,
      camera,
      selection,
      setSelection,
      items,
      stacking,
      itemOf,
      refs,
      linked,
      tool,
      spaceHeld,
      onNote: addNote,
      onShape: addShape,
      onMove: edits.commit,
      onLink: edits.addLink,
    });

  function connectSelection(ids: string[]) {
    if (ids.length !== 2 || !ids.every((id) => itemOf(id))) return false;
    edits.addLink(ids[0], ids[1]);
    return true;
  }

  const { menu, onDoubleClick, onContextMenu, closeMenu } = useBoardMenu({
    itemOf,
    selection,
    setSelection,
    worldOf,
    onSearch: focusSearch,
    onConnect: connectSelection,
    onGroup: (ids) => dispatch({ type: "folder-created", id: `folder:${newId()}`, items: ids }),
    onNote: addNote,
    onShape: addShape,
    onEdit: edits.edit,
    onPreview: (id) =>
      onPreview(
        items.filter((item) => item.kind === "pin").map((item) => item.id),
        id,
      ),
    onReorder: reorder,
    onRemove: remove,
  });

  const fit = () => {
    const picked = items.filter((item) => selection.includes(item.id));
    const chosen = picked.length ? picked : items;
    const box = surface.current;
    if (!chosen.length || !box) return;

    const extents = chosen.map(extentOf);
    const x = Math.min(...extents.map((e) => e.x0));
    const y = Math.min(...extents.map((e) => e.y0));
    const w = Math.max(...extents.map((e) => e.x1)) - x;
    const h = Math.max(...extents.map((e) => e.y1)) - y;

    camera.flyTo(fitBounds({ x, y, w, h }, visibleArea(box), picked.length ? MAX_SCALE : 1));
  };
  const zoom = (factor?: number) => {
    const box = surface.current;
    const area = box && visibleArea(box);
    if (area)
      camera.flyTo(zoomAt(view, { x: area.left + area.width / 2, y: area.height / 2 }, factor ?? 1 / view.scale));
  };
  const centerOfView = (): Point => {
    const area = surface.current ? visibleArea(surface.current) : { left: 0, width: 0, height: 0 };
    return {
      x: (area.left + area.width / 2 - view.x) / view.scale,
      y: (area.height / 2 - view.y) / view.scale,
    };
  };
  const add = (images: Reference[], at: Point, from?: Point, placementArea?: Pick<Box, "w" | "h">) => {
    if (images.length === 1 && !byId.has(images[0].id)) setArrival({ id: images[0].id, from });
    dispatch({ type: "refs-added", spaceId: space.id, refs: images, at, placementArea });
  };
  useImperativeHandle(ref, () => ({
    focusSearch,
    focusCanvas,
    removeItems: remove,
    placeReference: (reference, from) => {
      const canvas = surface.current;
      if (!canvas) return;
      const box = canvas.getBoundingClientRect();
      const area = visibleArea(canvas);
      const at = centerOfView();
      const w = area.width / view.scale;
      const h = area.height / view.scale;
      add([reference], at, { x: from.x - box.left, y: from.y - box.top }, { w, h });
    },
  }));
  const { importing, fromFiles, fromDrop } = useBoardImport({
    inactive,
    centerOfView,
    add,
    readImages,
    nativeDropAt: ({ x, y }) => {
      setDropping(false);
      const target = document.elementFromPoint(x, y);
      return surface.current?.contains(target) && !closest(target, CANVAS_CONTROLS)
        ? worldOf({ clientX: x, clientY: y })
        : null;
    },
    onError: onImportError,
  });

  const shortcut = (key: string) => {
    if (key === "z" && edits.removedCount) edits.undo();
    else if (key === "n")
      addNote(pointer.current ? worldOf({ clientX: pointer.current.x, clientY: pointer.current.y }) : centerOfView());
    else if (key === "o") fromFiles();
    else if (key === "a") setSelection(items.map((item) => item.id));
    else if (LAYER_KEYS[key]) reorder(selection, LAYER_KEYS[key]);
    else return viewShortcut(key, fit, zoom);
    return true;
  };

  const dots = dotGrid(view);
  const showItemTools = !inactive && tool === "select" && !grip && !panning && !linking;
  const selected = showItemTools && selection.length === 1 ? itemOf(selection[0]) : undefined;
  const selectedBounds = selected && extentOf(selected);
  const searchImage = selected?.kind === "pin" ? refs[selected.id] : undefined;
  const toolsAt = selectedBounds && {
    x: Math.round(view.x + ((selectedBounds.x0 + selectedBounds.x1) / 2) * view.scale),
    y: Math.round(view.y + selectedBounds.y0 * view.scale - 14),
  };

  const cursor = holdingItem
    ? "cursor-grabbing [&_*]:cursor-grabbing!"
    : panning
      ? "cursor-grabbing"
      : spaceHeld
        ? "cursor-grab"
        : linking || tool !== "select"
          ? "cursor-crosshair"
          : "[&_[data-pin][role=button]]:cursor-grab";

  return (
    <div
      ref={surface}
      data-drop="board"
      aria-label="Project canvas"
      tabIndex={-1}
      inert={inactive}
      onMouseDownCapture={(event) => {
        if (event.button === 1) event.preventDefault();
      }}
      onAuxClickCapture={(event) => {
        if (event.button === 1) event.preventDefault();
      }}
      onDragOver={(event) => {
        if (closest(event.target, CANVAS_CONTROLS)) return;
        event.preventDefault();
        if (isReferenceDrag(event.dataTransfer)) return;
        if (
          event.dataTransfer.types.some((type) =>
            ["Files", "text/uri-list", "text/html", "text/x-moz-url"].includes(type),
          )
        ) {
          event.dataTransfer.dropEffect = "copy";
          setDropping(true);
        }
      }}
      onDragLeave={(event) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget))
          setDropping(false);
      }}
      onDrop={(event) => {
        setDropping(false);
        if (closest(event.target, CANVAS_CONTROLS)) return;
        event.preventDefault();
        fromDrop(event.dataTransfer, worldOf(event));
      }}
      {...handlers}
      onDoubleClick={onDoubleClick}
      onContextMenu={onContextMenu}
      className={`canvas-surface absolute inset-0 touch-none overflow-hidden ${cursor}`}
      style={{
        "--dot-step": dots.step,
        "--dot-x": dots.x,
        "--dot-y": dots.y,
        "--dot-fade": dots.fade,
      }}
    >
      <div className="canvas-dots" />
      <BoardScene
        items={items}
        links={links}
        linked={linked}
        view={view}
        selection={selection}
        refs={refs}
        stacking={stacking}
        live={live}
        moving={grip === "move"}
        resizing={grip === "resize"}
        editing={edits.editing}
        linking={linking}
        draft={draft}
        noteAim={tool === "note" ? aim : null}
        arrival={arrival}
        finishArrival={finishArrival}
        finishText={edits.finishText}
        selectItem={selectItem}
        onRemoveLink={
          tool === "select" && !spaceHeld && !panning && !grip && !linking
            ? (id) => {
                focusCanvas();
                remove([id]);
              }
            : undefined
        }
        onImageSize={measureImage}
      />
      {selected?.kind === "note" && toolsAt && (
        <NoteTools
          position={toolsAt}
          fontSize={selected.source.fontSize ?? NOTE.fontSize}
          editing={edits.editing === selected.id}
          onChange={(size) => edits.changeFontSize(selected.id, size)}
        />
      )}
      {selected?.kind === "shape" && toolsAt && (
        <ShapeTools
          position={toolsAt}
          shape={selected.source}
          onChange={(style) => edits.changeShape(selected.id, style)}
        />
      )}
      {(isTauri() || import.meta.env.DEV) && toolsAt && searchImage && (
        <button
          type="button"
          data-search
          data-tooltip="Sends a copy of the image to online search providers"
          aria-description="Sends a copy of the image to online search providers"
          aria-controls="search-results"
          onClick={() => onSearchSimilar(searchImage)}
          className="workspace-toolbar press absolute z-20 flex h-9 origin-bottom -translate-x-1/2 -translate-y-full animate-menu-in items-center gap-1.5 rounded-lg bg-surface pr-3 pl-1.5 text-sm font-medium whitespace-nowrap text-fg hover:bg-primary/10"
          style={{ left: toolsAt.x, top: Math.max(44, toolsAt.y), "--menu-from": "4px" }}
        >
          {similarBusy === searchImage.id ? (
            <span className="search-icon">
              <Orbit size={17} />
            </span>
          ) : (
            <SearchIcon />
          )}
          Find similar
        </button>
      )}
      {!items.length && <EmptyBoard onSearch={focusSearch} onImport={fromFiles} />}
      {dropping && (
        <div
          aria-hidden
          className="pointer-events-none absolute top-2 right-[max(1rem,var(--right))] bottom-2 left-[calc(var(--left)+3rem)] z-30 animate-fade-in rounded-2xl border-2 border-dashed border-primary-ink/60 bg-primary/10"
        />
      )}
      <p role="status" className="sr-only">
        {dropping ? "Drop to add images" : importing ? "Importing images…" : ""}
      </p>
      <ReferenceSearch input={searchInput} busy={searchBusy} onSearch={onSearch} onClose={focusCanvas} />
      {marquee && (
        <div
          className="pointer-events-none absolute top-0 left-0 rounded-sm border border-fg/40 bg-fg/5"
          style={{ translate: `${marquee.x}px ${marquee.y}px`, width: marquee.w, height: marquee.h }}
        />
      )}
      {!inactive && (
        <Toolbar
          tools={BOARD_TOOLS}
          tool={tool}
          onTool={chooseTool}
          onImport={fromFiles}
          zoom={{
            scale: view.scale,
            onFit: fit,
            fitLabel: selection.some((id) => itemOf(id)) ? "Fit selection" : "Fit all",
            onActual: () => zoom(),
          }}
        />
      )}
      <NoticeStack>
        {importing && !dropping && (
          <span className="grid size-11 animate-rise-in place-items-center rounded-lg border border-line bg-surface shadow-float">
            <Orbit size={24} />
          </span>
        )}
        {notices}
        {edits.removedCount > 0 && edits.removedKey !== quietRemoval && (
          <RemovalNotice
            key={edits.removedKey}
            count={edits.removedCount}
            onUndo={edits.undo}
            onDismiss={edits.dismissRemoval}
            onTimeout={() => setQuietRemoval(edits.removedKey)}
          />
        )}
      </NoticeStack>
      {menu && <ContextMenu x={menu.x} y={menu.y} entries={menu.entries} onClose={closeMenu} />}
    </div>
  );
}
