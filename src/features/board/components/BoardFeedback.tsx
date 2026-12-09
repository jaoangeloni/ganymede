import { IconButton } from "../../../components/IconButton";
import { Notice, noticeAction } from "../../../components/Notice";

interface Props {
  count: number;
  onUndo(): void;
  onDismiss(): void;
  onTimeout(): void;
}

export function RemovalNotice({ count, onUndo, onDismiss, onTimeout }: Props) {
  return (
    <Notice onTimeout={onTimeout}>
      <span role="status">{count === 1 ? "Item removed" : "Items removed"}</span>
      <button type="button" onClick={onUndo} className={noticeAction}>
        Undo
      </button>
      <IconButton icon="close" label="Dismiss" onClick={onDismiss} />
    </Notice>
  );
}
