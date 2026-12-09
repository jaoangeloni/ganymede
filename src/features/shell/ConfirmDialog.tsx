import { Dialog, dialogActions } from "../../components/Dialog";

interface Confirmation {
  title: string;
  body: string;
  action: string;
  onConfirm(): void;
}

export function ConfirmDialog({ title, body, action, onConfirm, onClose }: Confirmation & { onClose(): void }) {
  return (
    <Dialog title={title} onClose={onClose}>
      {(close) => (
        <>
          <p className="mt-1.5 text-muted">{body}</p>
          <div className={dialogActions}>
            <button type="button" autoFocus data-variant="quiet" className="action-button" onClick={close}>
              Cancel
            </button>
            <button
              type="button"
              data-variant="danger"
              className="action-button"
              onClick={() => {
                onConfirm();
                close();
              }}
            >
              {action}
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
}
