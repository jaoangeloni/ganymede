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
  const matching = spaces.filter((space) => space.name.toLowerCase().includes(query));
  const recent = matching.find((space) => space.id === recentId);
  const ordered = [...(recent ? [recent] : []), ...matching.filter((space) => space.id !== recentId).reverse()];

  useEffect(() => {
    if (restoreFocus)
      hub.current?.querySelector<HTMLButtonElement>(`[data-project="${CSS.escape(recentId)}"]`)?.focus();
  }, [recentId, restoreFocus]);

  return (
    <main ref={hub} aria-labelledby="projects-title" className="min-h-0 flex-1 overflow-y-auto bg-(--backdrop)">
      <div className="mx-auto max-w-7xl px-5 py-7 sm:px-10 sm:py-10">
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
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
              <h1 id="projects-title" className="font-display text-4xl leading-none font-semibold tracking-tight">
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
                className="w-full bg-surface pl-9 text-sm inset-ring-1 inset-ring-control-line"
              />
            </label>
            <button type="button" className="action-button" onClick={onCreate}>
              <Icon name="plus" size={16} /> New project
            </button>
          </div>
        </header>
        {ordered.length ? (
          <ul aria-label="Project list" className="project-grid mt-8 grid gap-x-3 gap-y-9 sm:mt-12 sm:gap-x-6">
            {ordered.map((space) => (
              <li key={space.id} className="relative min-w-0">
                <ProjectCard space={space} refs={refs} onOpen={() => onOpen(space.id)} />
                <div className="absolute right-3 bottom-2 sm:right-4">
                  <Menu label={`Actions for ${space.name}`}>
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
          <div className="mt-8 sm:mt-12">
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
