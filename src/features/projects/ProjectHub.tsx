import { useEffect, useRef, useState } from "react";
import { Icon, SearchIcon } from "../../components/Icon";
import { Menu, MenuItem } from "../../components/Menu";
import { TextField } from "../../components/TextField";
import { ConfirmDialog } from "../shell/ConfirmDialog";
import type { Reference, Space } from "../../types";
import { ProjectCard } from "./ProjectCard";

interface Props {
  spaces: Space[];
  refs: Record<string, Reference>;
  recentId: string;
  restoreFocus: boolean;
  onOpen(id: string): void;
  onCreate(): void;
  onDuplicate(id: string): void;
  onDelete(id: string): void;
}

export function ProjectHub({ spaces, refs, recentId, restoreFocus, onOpen, onCreate, onDuplicate, onDelete }: Props) {
  const [filter, setFilter] = useState("");
  const [deleteProject, setDeleteProject] = useState<Space | null>(null);
  const hub = useRef<HTMLElement>(null);
  const query = filter.trim().toLowerCase();
  const matching = spaces
    .map((space, index) => ({ space, index }))
    .filter(({ space }) => space.name.toLowerCase().includes(query));
  const recent = matching.find(({ space }) => space.id === recentId);
  const ordered = [...(recent ? [recent] : []), ...matching.filter((project) => project !== recent).reverse()];

  useEffect(() => {
    if (restoreFocus)
      hub.current?.querySelector<HTMLButtonElement>(`[data-project="${CSS.escape(recentId)}"]`)?.focus();
  }, [recentId, restoreFocus]);

  return (
    <main ref={hub} aria-labelledby="projects-title" className="relative min-h-0 flex-1 overflow-hidden bg-bg">
      <div aria-hidden className="canvas-dots" />
      <div className="relative h-full overflow-y-auto">
        <div className="mx-auto max-w-7xl p-4 sm:p-8">
          <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-3 shadow-float sm:p-4">
            <div className="flex min-w-0 items-center gap-3">
              <img
                src={new URL("../../assets/mark.svg", import.meta.url).href}
                width={36}
                height={36}
                alt="Ganymede"
                draggable={false}
                className="shrink-0"
              />
              <div>
                <h1 id="projects-title" className="font-display text-3xl leading-none font-semibold tracking-tight">
                  Projects
                </h1>
                <p className="mt-1 text-xs text-muted tabular-nums" role="status">
                  {ordered.length} {ordered.length === 1 ? "project" : "projects"}
                </p>
              </div>
            </div>

            <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
              <label className="relative flex min-w-40 flex-1 items-center sm:w-55">
                <SearchIcon className="pointer-events-none absolute left-1.5" />
                <TextField
                  aria-label="Find a project"
                  placeholder="Find a project…"
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setFilter("");
                  }}
                  className="w-full pl-9 text-sm inset-ring-1 inset-ring-control-line"
                />
              </label>
              <button type="button" className="action-button" onClick={onCreate}>
                <Icon name="plus" size={16} /> New project
              </button>
            </div>
          </header>
          {ordered.length ? (
            <ul aria-label="Project list" className="project-grid mt-4 grid gap-3 sm:gap-4">
              {ordered.map(({ space, index }) => (
                <li
                  key={space.id}
                  className="relative min-w-0 rounded-xl border border-line bg-surface shadow-float transition-colors hover:border-control-line"
                >
                  <ProjectCard space={space} refs={refs} index={index} onOpen={() => onOpen(space.id)} />
                  <div className="absolute right-2 bottom-2">
                    <Menu label={`Actions for ${space.name}`} variant="duotone">
                      <MenuItem icon="copy" onClick={() => onDuplicate(space.id)}>
                        Duplicate project
                      </MenuItem>
                      <MenuItem icon="trash" onClick={() => setDeleteProject(space)}>
                        Delete project
                      </MenuItem>
                    </Menu>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 rounded-xl border border-line bg-surface p-4 shadow-float">
              <p className="font-medium">No projects match your search.</p>
              <button
                type="button"
                className="mt-2 text-sm text-primary-ink underline underline-offset-4"
                onClick={() => setFilter("")}
              >
                Clear search
              </button>
            </div>
          )}
        </div>
      </div>
      {deleteProject && (
        <ConfirmDialog
          title="Delete project?"
          body={`“${deleteProject.name}” and its contents will be removed.`}
          action="Delete"
          onConfirm={() => onDelete(deleteProject.id)}
          onClose={() => setDeleteProject(null)}
        />
      )}
    </main>
  );
}
