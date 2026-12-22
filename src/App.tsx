import { useEffect, useReducer, useState } from "react";
import { ProjectHub } from "./features/projects/ProjectHub";
import { WindowFrame } from "./features/shell/window/WindowFrame";
import { Workspace } from "./features/shell/Workspace";
import { Notice, noticeAction, NoticeStack } from "./components/Notice";
import { closeWindow } from "./lib/api";
import { newId } from "./lib/library";
import { slide } from "./lib/platform";
import { persist } from "./lib/store";
import { reducer, type AppState } from "./state";

export default function App({ opened }: { opened: AppState }) {
  const [state, dispatch] = useReducer(reducer, opened);
  const [workspace, setWorkspace] = useState(false);
  const [restoreFocus, setRestoreFocus] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const { library, spaceId, recent } = state;
  const space = library.spaces.find((item) => item.id === spaceId);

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

  const openSpace = (id: string) =>
    slide(() => {
      dispatch({ type: "space-opened", id });
      setWorkspace(true);
    }, "forward");
  const createSpace = (name: string) =>
    slide(() => {
      dispatch({ type: "space-created", id: newId(), name });
      setWorkspace(true);
    }, "forward");
  const showProjects = () =>
    slide(() => {
      setWorkspace(false);
      setRestoreFocus(true);
    }, "back");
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

  const saveNotice = saveFailed && (
    <Notice icon="warning">
      <span role="alert">Couldn’t save this project</span>
      <button type="button" className={noticeAction} onClick={() => void save()}>
        Retry
      </button>
    </Notice>
  );

  return (
    <WindowFrame
      onClose={async () => {
        if (await save()) await closeWindow();
      }}
    >
      {workspace && space ? (
        <Workspace
          key={spaceId}
          library={library}
          space={space}
          dispatch={dispatch}
          notice={saveNotice}
          onProjects={showProjects}
        />
      ) : (
        <ProjectHub
          spaces={library.spaces}
          refs={library.refs}
          recent={recent}
          restoreFocus={restoreFocus}
          onOpen={openSpace}
          onCreate={createSpace}
          onDuplicate={(id) => dispatch({ type: "space-duplicated", id, copyId: newId() })}
          onDelete={(id) => dispatch({ type: "space-deleted", id })}
        />
      )}
      {!(workspace && space) && <NoticeStack className="inset-x-4 top-11">{saveNotice}</NoticeStack>}
    </WindowFrame>
  );
}
