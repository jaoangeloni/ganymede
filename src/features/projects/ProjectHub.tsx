import { useEffect, useRef, useState } from "react";
import { Dialog, dialogActions } from "../../components/Dialog";
import { Icon } from "../../components/Icon";
import { Menu, MenuItem } from "../../components/Menu";
import { noticeAction } from "../../components/Notice";
import { TextField } from "../../components/TextField";
import type { Reference, Space } from "../../types";
import { NewProjectDialog } from "./NewProjectDialog";
import { ProjectCard } from "./ProjectCard";
import { PrintGallery } from "./PrintGallery";

interface Props {
  spaces: Space[];
  refs: Record<string, Reference>;
  recent: string[];
  restoreFocus: boolean;
  onOpen(id: string): void;
  onCreate(name: string): void;
  onDuplicate(id: string): void;
  onDelete(id: string): void;
}

export function ProjectHub({ spaces, refs, recent, restoreFocus, onOpen, onCreate, onDuplicate, onDelete }: Props) {
  const [filter, setFilter] = useState("");
  const [deleteProject, setDeleteProject] = useState<Space | null>(null);
  const [creating, setCreating] = useState(false);
  const hub = useRef<HTMLElement>(null);

  const query = filter.trim().toLowerCase();
  const matching = spaces.filter((space) => space.name.toLowerCase().includes(query));
  const ordered = [
    ...recent.flatMap((id) => matching.find((space) => space.id === id) ?? []),
    ...matching.filter((space) => !recent.includes(space.id)).reverse(),
  ];

  const lastOpened = recent[0];
  useEffect(() => {
    if (restoreFocus && lastOpened)
      hub.current?.querySelector<HTMLButtonElement>(`[data-project="${CSS.escape(lastOpened)}"]`)?.focus();
  }, [lastOpened, restoreFocus]);

  return (
    <main ref={hub} data-page aria-labelledby="projects-title" className="min-h-0 flex-1 overflow-y-auto bg-backdrop">
      <div className="mx-auto flex min-h-full max-w-7xl flex-col px-5 py-7 sm:px-10 sm:py-10">
        <PrintGallery spaces={spaces} refs={refs} onOpen={onOpen} />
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
              <p className="sr-only" role="status">
                {ordered.length} {ordered.length === 1 ? "project" : "projects"}
              </p>
            </div>
          </div>

          <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
            <label className="relative flex min-w-40 flex-1 items-center sm:w-55">
              <span className="pointer-events-none absolute left-2.5">
                <Icon name="search" size={18} />
              </span>
              <TextField
                aria-label="Find a project"
                placeholder="Find a project…"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setFilter("");
                }}
                className="w-full pl-9"
              />
            </label>
            <button type="button" className="action-button" onClick={() => setCreating(true)}>
              <Icon name="plus" size={16} /> New project
            </button>
          </div>
        </header>
        {ordered.length ? (
          <ul
            aria-label="Project list"
            className="project-grid -mx-3 mt-3 grid gap-x-3 gap-y-6 sm:-mx-4 sm:mt-4 sm:gap-x-4"
          >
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
          <div className="-mb-7 flex flex-1 flex-col items-center justify-center gap-3 py-12 text-center sm:-mb-10">
            {spaces.length > 0 && <Icon name="search" size={48} />}
            <p className="text-sm font-medium text-muted">
              {spaces.length ? "No projects match your search" : "No projects yet"}
            </p>
            {spaces.length > 0 && (
              <button type="button" className={`${noticeAction} -mt-1`} onClick={() => setFilter("")}>
                Clear search
              </button>
            )}
          </div>
        )}
      </div>
      {creating && <NewProjectDialog onCreate={onCreate} onClose={() => setCreating(false)} />}
      {deleteProject && (
        <Dialog
          title="Delete project?"
          icon="trash"
          onClose={() => {
            setDeleteProject(null);
            requestAnimationFrame(() => {
              if (document.activeElement === document.body)
                hub.current?.querySelector<HTMLElement>("[data-project], header .action-button")?.focus();
            });
          }}
        >
          {(close) => (
            <>
              <p className="mt-1.5 text-muted">“{deleteProject.name}” and its contents will be removed.</p>
              <div className={dialogActions}>
                <button type="button" autoFocus data-variant="quiet" className="action-button" onClick={close}>
                  Cancel
                </button>
                <button
                  type="button"
                  data-variant="danger"
                  className="action-button"
                  onClick={() => {
                    onDelete(deleteProject.id);
                    close();
                  }}
                >
                  Delete
                </button>
              </div>
            </>
          )}
        </Dialog>
      )}
    </main>
  );
}
