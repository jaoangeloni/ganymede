import { useEffect, useReducer, useState } from "react";
import { ProjectHub } from "./features/projects/ProjectHub";
import { WindowFrame } from "./features/shell/window/WindowFrame";
import { Workspace } from "./features/shell/Workspace";
import { closeWindow } from "./lib/api";
import { newId } from "./lib/library";
import { persist } from "./lib/store";
import { reducer, type AppState } from "./state";

export default function App({ opened }: { opened: AppState }) {
  const [state, dispatch] = useReducer(reducer, opened);
  const [workspace, setWorkspace] = useState<"open" | "new" | null>(null);
  const [restoreFocus, setRestoreFocus] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const { library, spaceId } = state;
  const space = library.spaces.find((item) => item.id === spaceId) ?? library.spaces[0];

  useEffect(() => {
    let current = true;
    void persist(state).then(
      () => {
        if (current) setSaveFailed(false);
      },
      () => {
        if (current) setSaveFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, [state]);

  const openSpace = (id: string) => {
    dispatch({ type: "space-opened", id });
    setWorkspace("open");
  };
  const createSpace = () => {
    dispatch({ type: "space-created", id: newId() });
    setWorkspace("new");
  };
  const showProjects = () => {
    setWorkspace(null);
    setRestoreFocus(true);
  };
  const save = async () => {
    try {
      await persist(state);
      setSaveFailed(false);
      return true;
    } catch {
      setSaveFailed(true);
      return false;
    }
  };

  return (
    <WindowFrame
      onClose={async () => {
        if (await save()) await closeWindow();
      }}
    >
      {workspace ? (
        <Workspace
          key={spaceId}
          library={library}
          space={space}
          dispatch={dispatch}
          renameInitially={workspace === "new"}
          onProjects={showProjects}
        />
      ) : (
        <ProjectHub
          spaces={library.spaces}
          refs={library.refs}
          recentId={spaceId}
          restoreFocus={restoreFocus}
          onOpen={openSpace}
          onCreate={createSpace}
          onDuplicate={(id) => dispatch({ type: "space-duplicated", id, copyId: newId() })}
          onDelete={(id) => dispatch({ type: "space-deleted", id, replacementId: newId() })}
        />
      )}
      {saveFailed && (
        <div
          role="alert"
          className="absolute right-3 bottom-3 z-50 flex items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2 shadow-float"
        >
          Couldn’t save this project.
          <button
            type="button"
            className="rounded-md px-2 py-1 text-primary-ink hover:bg-skeleton"
            onClick={() => void save()}
          >
            Retry
          </button>
        </div>
      )}
    </WindowFrame>
  );
}
