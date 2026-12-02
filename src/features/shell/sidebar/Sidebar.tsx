import type { ReactNode } from "react";
import { Icon } from "../../../components/Icon";
import { IconButton } from "../../../components/IconButton";

interface Props {
  collapsed: boolean;
  children: ReactNode;
  onCollapse(): void;
  onProjects(): void;
}

export function Sidebar({ collapsed, children, onCollapse, onProjects }: Props) {
  return (
    <aside
      aria-label="Workspace"
      className={`absolute inset-y-2 left-2 z-40 flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-float transition-[width] duration-230 ease-swift ${collapsed ? "w-12" : "w-60"}`}
    >
      <div className={`flex shrink-0 items-center gap-1 px-2 ${collapsed ? "flex-col py-2" : "h-10"}`}>
        <button
          type="button"
          aria-label="Back to projects"
          data-tooltip="Back to projects"
          onClick={onProjects}
          className={`flex h-8 min-w-0 items-center gap-2 rounded-md text-muted transition-colors hover:bg-skeleton hover:text-fg ${collapsed ? "w-8 justify-center" : "flex-1 justify-start px-2"}`}
        >
          <Icon name="left" size={16} />
          {!collapsed && <span className="text-sm font-semibold text-fg">Projects</span>}
        </button>
        <IconButton
          icon="sidebar"
          variant="duotone"
          label={collapsed ? "Open sidebar" : "Close sidebar"}
          onClick={onCollapse}
        />
      </div>
      {!collapsed && children}
    </aside>
  );
}
