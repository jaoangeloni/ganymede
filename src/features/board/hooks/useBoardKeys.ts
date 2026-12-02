import { useEffect, useEffectEvent, useState } from "react";
import { closest, isEditable } from "../../../lib/platform";
import type { Tool } from "../components/Toolbar";

const TOOLS: Record<string, Tool> = { v: "select", n: "note", r: "shape" };

interface Options {
  inactive: boolean;
  onTool(tool: Tool): void;
  onShortcut(key: string): boolean;
  onSearch(): void;
  onAction(key: string): boolean;
  onEscape(): void;
  onDelete(): void;
}

export function useBoardKeys({ inactive, onTool, onShortcut, onSearch, onAction, onEscape, onDelete }: Options) {
  const [spaceHeld, setSpaceHeld] = useState(false);
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || inactive || document.querySelector("dialog[open]")) return;
    const key = event.key.toLowerCase();
    const modified = event.ctrlKey || event.metaKey;
    if (modified && key === "k") {
      event.preventDefault();
      onSearch();
      return;
    }
    if (isEditable(event.target) || closest(event.target, "[data-search], [data-note-tools], nav, aside, header"))
      return;
    if (key === " " && !(event.target instanceof HTMLButtonElement)) setSpaceHeld(true);
    if (modified) {
      if (!event.altKey && onShortcut(key)) event.preventDefault();
      return;
    }
    if (!event.altKey && !(event.target instanceof HTMLButtonElement) && onAction(key)) {
      event.preventDefault();
      return;
    }
    if (key === "escape") onEscape();
    else if (!event.altKey && key === "f") {
      event.preventDefault();
      onSearch();
    } else if (!event.altKey && TOOLS[key]) onTool(TOOLS[key]);
    else if (key === "delete" || key === "backspace") onDelete();
  });

  useEffect(() => {
    const key = (event: KeyboardEvent) => onKey(event);
    const up = (event: KeyboardEvent) => {
      if (event.key === " ") setSpaceHeld(false);
    };
    const blur = () => setSpaceHeld(false);
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  return spaceHeld;
}
