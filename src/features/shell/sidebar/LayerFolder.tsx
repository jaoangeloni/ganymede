import { useId, useRef, useState, type DragEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { Icon } from "../../../components/Icon";
import { IconButton } from "../../../components/IconButton";
import { animate } from "../../../lib/motion";
import type { BoardFolder } from "../../../types";
import { LayerNameField } from "./LayerNameField";

interface Props {
  folder: BoardFolder;
  editing: boolean;
  selected: boolean | "mixed";
  count: number;
  onSelect(event: MouseEvent<HTMLButtonElement>): void;
  onEdit(): void;
  onRename(name: string): void;
  onRemove(): void;
  onDragStart(event: DragEvent<HTMLButtonElement>): void;
  onDragEnd(): void;
  onMove(event: KeyboardEvent<HTMLButtonElement>): void;
  children: ReactNode;
}

export function LayerFolder({
  folder,
  editing,
  selected,
  count,
  onSelect,
  onEdit,
  onRename,
  onRemove,
  onDragStart,
  onDragEnd,
  onMove,
  children,
}: Props) {
  const [expanded, setExpanded] = useState(true);
  const contents = useId();
  const list = useRef<HTMLUListElement>(null);
  const icon = <Icon name="folder" size={20} />;

  function toggle() {
    setExpanded(!expanded);
    if (expanded) return;
    [...(list.current?.children ?? [])].forEach((row, i) =>
      animate(row, [{ opacity: 0, transform: "translateY(-12px)" }, {}], 420, "soft", {
        delay: 40 * Math.min(i + 1, 10),
      }),
    );
  }

  return (
    <>
      <div
        data-row={folder.id}
        data-expanded={expanded || undefined}
        className={`flex h-8 min-w-0 items-center gap-1 rounded-xl data-leaving:animate-row-out ${selected === "mixed" ? "bg-primary/10" : selected ? "glass-selected" : "glass-hover"}`}
      >
        <IconButton
          icon="right"
          label={`${expanded ? "Collapse" : "Expand"} ${folder.name}`}
          aria-expanded={expanded}
          aria-controls={contents}
          onClick={toggle}
          size={12}
          className={`size-6 before:hidden [&>svg]:transition-[rotate] [&>svg]:duration-480 [&>svg]:ease-soft ${expanded ? "[&>svg]:rotate-90" : ""}`}
        />
        {editing ? (
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {icon}
            <LayerNameField label="Folder name" name={folder.name} onFinish={onRename} />
          </div>
        ) : (
          <button
            type="button"
            data-layer-name
            data-tooltip={folder.name}
            aria-pressed={selected}
            aria-keyshortcuts="F2 Delete Alt+ArrowUp Alt+ArrowDown"
            draggable
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onClick={onSelect}
            onDoubleClick={onEdit}
            onKeyDown={(event) => {
              if (event.key === "Delete") {
                event.preventDefault();
                onRemove();
                return;
              }
              if (event.key === "F2") onEdit();
              onMove(event);
            }}
            className="flex min-w-0 flex-1 cursor-grab items-center gap-2 rounded-xl py-1 text-left text-sm font-medium active:cursor-grabbing"
          >
            {icon}
            <span className="truncate">{folder.name}</span>
          </button>
        )}
        <span className="grid w-8 shrink-0 place-items-center text-xs text-muted tabular-nums">{count}</span>
      </div>
      <div className="folder-contents" inert={!expanded}>
        <ul
          ref={list}
          id={contents}
          className="ml-3 min-h-0 space-y-0.5 overflow-hidden border-l border-line pl-[7px] [&>li:first-child]:mt-0.5"
        >
          {children}
        </ul>
      </div>
    </>
  );
}
