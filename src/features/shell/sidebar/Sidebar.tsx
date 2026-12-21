import { useState, type ReactNode } from "react";
import { IconButton } from "../../../components/IconButton";
import { TextField } from "../../../components/TextField";

interface Props {
  name: string;
  collapsed: boolean;
  children: ReactNode;
  onRename(name: string): void;
  onCollapse(): void;
  onProjects(): void;
}

export function Sidebar({ name, collapsed, children, onRename, onCollapse, onProjects }: Props) {
  const [renaming, setRenaming] = useState(false);

  return (
    <aside
      aria-label="Workspace"
      className={`window-panel absolute inset-y-2 left-2 z-40 flex flex-col overflow-hidden rounded-2xl transition-[width] duration-230 ease-swift ${collapsed ? "w-[50px]" : "w-60"}`}
    >
      <div className={`window-title flex shrink-0 items-center px-2 ${collapsed ? "flex-col gap-1 py-1" : "h-10"}`}>
        <IconButton icon="left" label="Back to projects" onClick={onProjects} />
        {!collapsed &&
          (renaming ? (
            <TextField
              variant="underline"
              autoFocus
              aria-label="Project name"
              defaultValue={name}
              maxLength={100}
              onFocus={(event) => event.currentTarget.select()}
              onBlur={(event) => {
                onRename(event.currentTarget.value);
                setRenaming(false);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
                if (event.key === "Escape") setRenaming(false);
              }}
              className="mr-1 w-0 flex-1 px-1.5 font-semibold"
            />
          ) : (
            <h1 className="mr-1 min-w-0 flex-1 animate-fade-in">
              <button
                type="button"
                data-tooltip={name}
                aria-description="Rename project"
                onClick={() => setRenaming(true)}
                className="block w-full truncate rounded-md px-1.5 py-1.5 text-left text-sm font-semibold text-fg transition-colors duration-150 hover:bg-primary/10"
              >
                {name}
              </button>
            </h1>
          ))}
        <IconButton
          icon="sidebar"
          size={19}
          label={collapsed ? "Open sidebar" : "Close sidebar"}
          onClick={onCollapse}
        />
      </div>
      {!collapsed && (
        <div className="flex min-h-0 flex-1 animate-fade-in flex-col [animation-delay:60ms]">{children}</div>
      )}
    </aside>
  );
}
