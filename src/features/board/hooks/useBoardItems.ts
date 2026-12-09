import { useCallback, useRef, useState, type Dispatch } from "react";
import { newId } from "../../../lib/library";
import type { Action } from "../../../state";
import type { BoardShape, Box, Point, Reference, Side, Space } from "../../../types";
import type { Item } from "../geometry";
import { NOTE, tiltFromId } from "../pins";

type Board = Space["board"];

const placementOf = ({ x, y, w, angle }: Item) => ({ x, y, w, angle: Math.round(angle * 10) / 10 });

export function useBoardItems(board: Board, refs: Record<string, Reference>, dispatch: Dispatch<Action>) {
  const [editing, edit] = useState<string | null>(null);
  const [removed, setRemoved] = useState<{ ids: string[]; board: Board; refs: Reference[] } | null>(null);
  const current = useRef(board);
  current.current = board;

  const finishText = useCallback(
    (id: string, text: string) => {
      edit(null);
      const note = current.current.notes?.find((item) => item.id === id);
      if (note && note.text !== text) dispatch({ type: "notes-changed", notes: [{ ...note, text }] });
    },
    [dispatch],
  );

  const addNote = (center: Point) => {
    const id = `note:${newId()}`;
    dispatch({
      type: "note-added",
      note: {
        id,
        x: Math.round(center.x - NOTE.w / 2),
        y: Math.round(center.y - NOTE.w / 2),
        w: NOTE.w,
        text: "",
        angle: tiltFromId(id),
      },
    });
    edit(id);
    return id;
  };

  const addShape = (box: Box) => {
    const id = `shape:${newId()}`;
    dispatch({ type: "shape-added", shape: { id, ...box } });
    return id;
  };

  const addLink = (from: string, to: string, fromSide?: Side, toSide?: Side) =>
    dispatch({ type: "board-linked", link: { id: `link:${newId()}`, from, to, fromSide, toSide } });

  const changeShape = (id: string, style: Partial<BoardShape>) => {
    const shape = current.current.shapes?.find((item) => item.id === id);
    if (shape) dispatch({ type: "shapes-changed", shapes: [{ ...shape, ...style }] });
  };

  const changeFontSize = (id: string, fontSize: number) => {
    const note = current.current.notes?.find((item) => item.id === id);
    if (note) dispatch({ type: "notes-changed", notes: [{ ...note, fontSize }] });
  };

  const commit = (changed: Item[]) => {
    const pins = changed.flatMap((item) => (item.kind === "pin" ? [{ ...item.source, ...placementOf(item) }] : []));
    const notes = changed.flatMap((item) => {
      const note = item.kind === "note" && board.notes?.find((other) => other.id === item.id);
      return note ? [{ ...note, ...placementOf(item) }] : [];
    });
    const shapes = changed.flatMap(({ kind, id, x, y, w, h }) => {
      const shape = kind === "shape" && board.shapes?.find((item) => item.id === id);
      return shape ? [{ ...shape, x, y, w, h }] : [];
    });
    if (pins.length) dispatch({ type: "pins-changed", pins });
    if (notes.length) dispatch({ type: "notes-changed", notes });
    if (shapes.length) dispatch({ type: "shapes-changed", shapes });
  };

  const remove = (ids: string[]) => {
    setRemoved({ ids, board, refs: ids.flatMap((id) => refs[id] ?? []) });
    dispatch({ type: "unpinned", ids });
  };

  const undo = () => {
    if (!removed) return;
    dispatch({ type: "items-restored", ...removed });
    setRemoved(null);
  };

  return {
    editing,
    edit,
    finishText,
    addNote,
    addShape,
    addLink,
    changeFontSize,
    changeShape,
    commit,
    remove,
    undo,
    removedCount: removed?.ids.length ?? 0,
    removedKey: removed?.ids.join(),
    dismissRemoval: () => setRemoved(null),
  };
}
