import {
  type Dispatch,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
  type SetStateAction,
} from "react";
import { flushSync } from "react-dom";
import { ContextMenu } from "../../components/ContextMenu";
import { Icon } from "../../components/Icon";
import { IconButton } from "../../components/IconButton";
import { Notice, noticeAction, NoticeStack } from "../../components/Notice";
import { Toolbar, type Tool, viewShortcut } from "./components/Toolbar";
import { ReferenceSearch } from "../search/ReferenceSearch";
import type { ImageImport } from "../../lib/images";
import { isReferenceDrag } from "../../lib/drag";
import { newId } from "../../lib/library";
import { fitBounds, MAX_SCALE, visibleArea, zoomAt } from "./camera";
import { ghost, leave } from "../../lib/motion";
import { closest } from "../../lib/platform";
import { ElementIcons } from "../../components/ElementIcons";
import type { Action } from "../../state";
import type { BoardLink, Box, Point, Reference, Space, Viewport } from "../../types";
import { usePanZoom } from "./hooks/usePanZoom";
import { useBoardGestures } from "./hooks/useBoardGestures";
import { useBoardKeys } from "./hooks/useBoardKeys";
import { type Restack, restack } from "./pins";
import { useBoardMenu } from "./hooks/useBoardMenu";
import { useBoardItems } from "./hooks/useBoardItems";
import { useBoardImport } from "./hooks/useBoardImport";
import { ROUNDS, useWand } from "./hooks/useWand";
import { BoardScene } from "./components/BoardScene";
import { DotGrid } from "./components/DotGrid";
import { EmptyBoard } from "./components/EmptyBoard";
import { FontSize, ItemTools, ShapeStyle } from "./components/ItemTools";
import { SizeLabel } from "./components/SizeLabel";
import { Wand } from "./components/Wand";
import { ARROW_HEAD, connectionPaths } from "./connections";
import { enterItems, enterLink, isBurst, lift, type Origin, recoil } from "./entrance";
import { boardItems, extentOf } from "./geometry";

const LAYER_KEYS: Record<string, Restack> = { "]": "forward", "[": "backward", "}": "front", "{": "back" };
const TOOLS_LABEL = { pin: "Image tools", note: "Note tools", shape: "Rectangle tools" };
const MAX_ANIMATED_REMOVALS = 40;
const NO_LINKS: BoardLink[] = [];
const CANVAS_CONTROLS = "[data-search]:not([data-hero]), [role=toolbar]";

export interface BoardActions {
  placeReference(ref: Reference, card: HTMLElement): void;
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
    const inside = zoomAt(space.board.viewport, { x: 0, y: 0 }, space.board.viewport.scale);
    if (inside !== space.board.viewport) dispatch({ type: "board-viewport-changed", viewport: inside });
  }, [space.board.viewport, dispatch]);

  const edits = useBoardItems(space.board, refs, dispatch);
  const [tool, setTool] = useState<Tool>("select");
  const [dropping, setDropping] = useState(false);
  const [quietRemoval, setQuietRemoval] = useState<string>();
  const [query, setQuery] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
  const wandInput = useRef<HTMLTextAreaElement>(null);
  const words = query.trim();
  const wielding = tool === "wand";

  const measureImage = useCallback(
    (id: string, width: number, height: number) => {
      dispatch({ type: "ref-sized", id, width, height });
    },
    [dispatch],
  );
  const focusCanvas = () => surface.current?.focus({ preventScroll: true });
  const focusSearch = () => (wandInput.current ?? searchInput.current)?.focus({ preventScroll: true });
  const chooseTool = (next: Tool) => {
    setTool(next);
    if (next !== "wand") focusCanvas();
    else if (!wielding) wand.refill();
  };
  const openSearch = () => {
    if (wielding) flushSync(() => setTool("select"));
    focusSearch();
  };

  const { items, stack, stacking, byId } = scene;
  const itemOf = (id: string) => byId.get(id);
  const links = space.board.links ?? NO_LINKS;

  const known = useRef<Set<string>>(null);
  const origin = useRef<Origin>(undefined);
  useLayoutEffect(() => {
    const canvas = surface.current;
    const before = known.current;
    known.current = new Set([...items, ...links].map(({ id }) => id));
    if (!canvas || !before) return;
    const added = items.filter(({ id }) => !before.has(id));
    if (added.length) enterItems(canvas, added, origin.current);
    if (isBurst(origin.current)) {
      const loose = items.filter(({ id, kind }) => before.has(id) && kind !== "shape");
      recoil(canvas, loose, links, origin.current.burst);
    }
    for (const { id } of links) if (!before.has(id)) enterLink(canvas, id);
    origin.current = undefined;
  });

  const remove = (ids: string[]) => {
    setSelection((current) => current.filter((id) => !ids.includes(id)));
    const gone = new Set(ids);
    for (const { id, from, to } of links) if (gone.has(from) || gone.has(to)) gone.add(id);
    if (gone.size > MAX_ANIMATED_REMOVALS) return edits.remove(ids);
    const nodes = document.querySelectorAll<HTMLElement>("[data-pin], [data-link], [data-row]");
    const leaving = [...nodes].filter(({ dataset }) => gone.has(dataset.pin ?? dataset.link ?? dataset.row ?? ""));
    void leave(...leaving).then(() => edits.remove(ids));
  };

  const discard = (ids: string[]) => {
    focusCanvas();
    remove(ids);
  };

  const reorder = (ids: string[], how: Restack) => {
    const picked = ids.filter((id) => stacking.has(id));
    if (picked.length) dispatch({ type: "board-reordered", order: restack(stack, picked, how) });
  };

  const spaceHeld = useBoardKeys({
    inactive,
    onTool: chooseTool,
    onShortcut: shortcut,
    onSearch: openSearch,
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
  const addShape = (box: Box, drawn?: boolean) => {
    if (drawn) origin.current = "drawn";
    setSelection([edits.addShape(box)]);
    setTool("select");
  };
  const { selectItem, live, grip, panning, holdingItem, marquee, linking, aim, draft, pointer, worldOf, handlers } =
    useBoardGestures({
      surface,
      camera,
      links,
      selection,
      setSelection,
      items,
      stacking,
      itemOf,
      refs,
      tool,
      spaceHeld,
      onNote: addNote,
      onCast: castWand,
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
    onSearch: openSearch,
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

  const dismissMenu = () => {
    closeMenu();
    if (wielding) focusSearch();
  };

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
    if (area) camera.zoom({ x: area.left + area.width / 2, y: area.height / 2 }, factor);
  };
  const centerOfView = (): Point => {
    const area = surface.current ? visibleArea(surface.current) : { left: 0, width: 0, height: 0 };
    return {
      x: (area.left + area.width / 2 - view.x) / view.scale,
      y: (area.height / 2 - view.y) / view.scale,
    };
  };
  const add = (images: Reference[], at: Point, placementArea?: Pick<Box, "w" | "h">) => {
    origin.current ??= at;
    dispatch({ type: "refs-added", spaceId: space.id, refs: images, at, placementArea });
  };
  const wand = useWand({
    placed: byId,
    onBurst: (images, at) => {
      origin.current = { burst: at };
      flushSync(() => dispatch({ type: "refs-added", spaceId: space.id, refs: images, at, scatter: true }));
    },
    onSpent: (search) => {
      if (wandInput.current?.value.trim() !== search) return;
      setQuery("");
      chooseTool("select");
    },
  });
  function castWand(at: Point) {
    focusSearch();
    void wand.cast(words, at);
  }
  const atPointer = () =>
    pointer.current ? worldOf({ clientX: pointer.current.x, clientY: pointer.current.y }) : centerOfView();
  useImperativeHandle(ref, () => ({
    focusSearch,
    focusCanvas,
    removeItems: remove,
    placeReference: (reference, card) => {
      const canvas = surface.current;
      if (!canvas || byId.has(reference.id)) return;
      origin.current = lift(card);
      const area = visibleArea(canvas);
      const at = centerOfView();
      const w = area.width / view.scale;
      const h = area.height / view.scale;
      add([reference], at, { w, h });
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

  function shortcut(key: string) {
    if (key === "z" && edits.removedCount) edits.undo();
    else if (key === "n") addNote(atPointer());
    else if (key === "o") fromFiles();
    else if (key === "a") setSelection(items.map((item) => item.id));
    else if (LAYER_KEYS[key]) reorder(selection, LAYER_KEYS[key]);
    else return viewShortcut(key, fit, zoom);
    return true;
  }

  const showTools = !inactive && tool === "select" && !grip && !panning && !linking && selection.length === 1;
  const selected = showTools ? itemOf(selection[0]) : undefined;
  const findingSimilar = !!selected && similarBusy === selected.id;
  const selectedLink = showTools ? links.find((link) => link.id === selection[0]) : undefined;
  const onScreen = (x: number, y: number): Point => ({ x: view.x + x * view.scale, y: view.y + y * view.scale });
  const edgeOf = (box: Parameters<typeof extentOf>[0], edge: "y0" | "y1") => {
    const extent = extentOf(box);
    return onScreen((extent.x0 + extent.x1) / 2, extent[edge]);
  };
  const middleOf = ({ from, to, fromSide, toSide }: BoardLink) => {
    const [source, target] = [itemOf(from), itemOf(to)];
    if (!source || !target) return undefined;
    const { middle } = connectionPaths(source, target, ARROW_HEAD / view.scale, fromSide, toSide);
    return onScreen(middle.x, middle.y);
  };
  const linkTools = selectedLink && middleOf(selectedLink);
  const sized = draft ? { ...draft, angle: 0 } : grip === "resize" ? live?.values().next().value : undefined;

  const hold = wielding ? "" : holdingItem || panning ? "cursor-grabbing" : spaceHeld ? "cursor-grab" : "";
  const cursor = wielding ? "cursor-none" : linking || tool !== "select" ? "cursor-crosshair" : "";

  return (
    <div
      ref={surface}
      data-drop="board"
      aria-label="Project canvas"
      tabIndex={-1}
      inert={inactive}
      onMouseDownCapture={(event) => {
        if (event.button === 1 || wielding) event.preventDefault();
      }}
      onPointerEnter={() => wielding && focusSearch()}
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
      onDoubleClick={wielding ? undefined : onDoubleClick}
      onContextMenu={onContextMenu}
      className={`absolute inset-0 touch-none overflow-clip bg-(image:--sky) ${hold || cursor} ${wielding ? "[&_:is(.glass,.floating-panel)]:cursor-default" : ""}`}
    >
      <DotGrid view={view} />
      <BoardScene
        scene={scene}
        links={links}
        view={view}
        settled={space.board.viewport.scale}
        cursor={cursor || "cursor-auto [&_[data-pin][role=button]]:cursor-grab"}
        selection={selection}
        refs={refs}
        live={live}
        moving={grip === "move"}
        resizing={grip === "resize"}
        editing={edits.editing}
        linking={linking}
        draft={draft}
        noteAim={tool === "note" ? aim : null}
        scanning={similarBusy}
        finishText={edits.finishText}
        selectItem={selectItem}
        onImageSize={measureImage}
      />
      {hold && <div aria-hidden className={`absolute inset-0 z-10 ${hold}`} />}
      {selected && (
        <ItemTools
          key={selected.id}
          label={TOOLS_LABEL[selected.kind]}
          position={edgeOf(selected, "y0")}
          editing={edits.editing === selected.id}
          onRemove={() => discard([selected.id])}
        >
          {selected.kind === "note" ? (
            <FontSize value={selected.source.fontSize} onChange={(size) => edits.changeFontSize(selected.id, size)} />
          ) : selected.kind === "shape" ? (
            <ShapeStyle shape={selected.source} onChange={(style) => edits.changeShape(selected.id, style)} />
          ) : (
            <button
              type="button"
              data-tooltip="Sends a copy of the image to online search providers"
              aria-description="Sends a copy of the image to online search providers"
              aria-controls="search-results"
              onClick={() => onSearchSimilar(refs[selected.id])}
              aria-busy={findingSimilar || undefined}
              className="press relative h-7.5 rounded-[10px] pr-2.5 pl-1 text-[15px] font-medium whitespace-nowrap"
            >
              <span className={`flex items-center gap-1 ${findingSimilar ? "opacity-0" : ""}`}>
                <Icon name="catalog" size={26} />
                Find similar
              </span>
              {findingSimilar && <ElementIcons size={18} className="loading absolute inset-0 items-center" />}
            </button>
          )}
        </ItemTools>
      )}
      {linkTools && (
        <ItemTools
          key={selection[0]}
          label="Connection tools"
          position={linkTools}
          onRemove={() => discard(selection)}
        />
      )}
      {sized && <SizeLabel box={sized} position={edgeOf(sized, "y1")} />}
      {!items.length && <EmptyBoard onImport={fromFiles} />}
      {dropping && (
        <div
          ref={ghost}
          aria-hidden
          className="pointer-events-none absolute top-2 right-[max(1rem,var(--right))] bottom-2 left-[calc(var(--left)+3.5rem)] z-30 animate-zone-in rounded-3xl border-2 border-dashed border-primary bg-primary/10 data-leaving:animate-zone-out"
        />
      )}
      <p role="status" className="sr-only">
        {dropping
          ? "Drop to add images"
          : importing
            ? "Importing images…"
            : wand.waiting.length
              ? "Searching Bing Images…"
              : ""}
      </p>
      {wand.waiting.map((at, index) => {
        const { x, y } = onScreen(at.x, at.y);
        return (
          <span
            key={index}
            aria-hidden
            className="floating-panel pointer-events-none absolute z-20 grid h-10 -translate-1/2 animate-fade-in place-items-center rounded-full px-3.5 [animation-delay:150ms]"
            style={{ left: x, top: y }}
          >
            <ElementIcons size={18} className="loading" />
          </span>
        );
      })}
      {wielding && (
        <Wand
          input={wandInput}
          pointer={pointer}
          query={query}
          rounds={words && `${wand.used(words)}/${ROUNDS}`}
          onQuery={setQuery}
          onCast={() => castWand(atPointer())}
          onClose={() => chooseTool("select")}
        />
      )}
      <ReferenceSearch
        hero={!items.length}
        input={searchInput}
        hidden={wielding}
        query={query}
        onQuery={setQuery}
        busy={searchBusy}
        onSearch={onSearch}
        onClose={focusCanvas}
      />
      {marquee && (
        <div
          className="pointer-events-none absolute top-0 left-0 rounded-md border border-primary bg-primary/10"
          style={{ translate: `${marquee.x}px ${marquee.y}px`, width: marquee.w, height: marquee.h }}
        />
      )}
      {!inactive && (
        <Toolbar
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
          <span
            ref={ghost}
            className="floating-panel grid h-11 animate-drop-in place-items-center rounded-full px-4 data-leaving:absolute data-leaving:animate-drop-out"
          >
            <ElementIcons size={20} className="loading" />
          </span>
        )}
        {notices}
        {wand.notice && (
          <Notice key={wand.notice.text} icon={wand.notice.icon} onTimeout={wand.dismissNotice}>
            <span role="alert">{wand.notice.text}</span>
            <IconButton icon="close" label="Dismiss" onClick={wand.dismissNotice} />
          </Notice>
        )}
        {edits.removedCount > 0 && edits.removedKey !== quietRemoval && (
          <Notice key={edits.removedKey} icon="trash" onTimeout={() => setQuietRemoval(edits.removedKey)}>
            <span role="status">{edits.removedCount === 1 ? "Item removed" : "Items removed"}</span>
            <button type="button" onClick={edits.undo} className={noticeAction}>
              Undo
            </button>
            <IconButton icon="close" label="Dismiss" onClick={edits.dismissRemoval} />
          </Notice>
        )}
      </NoticeStack>
      {menu && <ContextMenu x={menu.x} y={menu.y} entries={menu.entries} onClose={dismissMenu} />}
    </div>
  );
}
