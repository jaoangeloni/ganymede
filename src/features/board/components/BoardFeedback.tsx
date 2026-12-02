import type { RefObject } from "react";
import { Icon } from "../../../components/Icon";
import { IconButton } from "../../../components/IconButton";

const TRASH_STYLE = {
  off: "translate-y-2 scale-75 border-line bg-surface text-danger opacity-0",
  armed: "border-danger/60 bg-surface text-danger opacity-100",
  over: "scale-125 animate-wiggle border-transparent bg-danger text-on-danger opacity-100",
};

export type TrashState = keyof typeof TRASH_STYLE;

export function TrashTarget({ target, state }: { target: RefObject<HTMLDivElement | null>; state: TrashState }) {
  return (
    <div
      ref={target}
      aria-hidden
      className={`pointer-events-none absolute right-[max(0.75rem,var(--right))] bottom-3 z-30 grid size-11 place-items-center rounded-xl border shadow-float transition-[opacity,scale,translate,background-color,color,border-color] duration-200 ease-swift ${TRASH_STYLE[state]}`}
    >
      <Icon name="trash" size={18} />
    </div>
  );
}

export function RemovalNotice({ count, onUndo, onDismiss }: { count: number; onUndo(): void; onDismiss(): void }) {
  return (
    <div className="absolute top-3 right-[max(3rem,var(--right))] z-20 flex animate-rise-in items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 shadow-float">
      <span role="status">{count === 1 ? "Item removed" : "Items removed"}</span>
      <button type="button" onClick={onUndo} className="rounded-md px-2 py-1 text-primary-ink hover:bg-skeleton">
        Undo
      </button>
      <IconButton icon="close" label="Dismiss" size={14} onClick={onDismiss} />
    </div>
  );
}
