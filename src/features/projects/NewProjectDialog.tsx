import { useState } from "react";
import { Dialog, dialogActions } from "../../components/Dialog";
import { TextField } from "../../components/TextField";

export function NewProjectDialog({ onCreate, onClose }: { onCreate(name: string): void; onClose(): void }) {
  const [name, setName] = useState("");

  return (
    <Dialog title="New project" icon="folder" onClose={onClose}>
      {(close) => (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!name.trim()) return;
            close(() => onCreate(name));
          }}
        >
          <TextField
            autoFocus
            aria-label="Project name"
            placeholder="Project name"
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-4 w-full"
          />
          <div className={dialogActions}>
            <button type="button" data-variant="quiet" className="action-button" onClick={() => close()}>
              Cancel
            </button>
            <button type="submit" disabled={!name.trim()} className="action-button">
              Create
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
