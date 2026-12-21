import { useEffect, useId, useRef, type ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

export function Dialog({
  title,
  icon,
  onClose,
  children,
}: {
  title: string;
  icon: IconName;
  onClose(): void;
  children(close: () => void): ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const close = () => dialog.current?.close();

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && close()}
      className="floating-panel m-auto w-[min(380px,calc(100%-2rem))] animate-rise-in rounded-2xl p-5 text-fg backdrop:animate-fade-in backdrop:bg-black/35"
    >
      <h2 id={titleId} className="flex items-center gap-2 text-base font-semibold">
        <Icon name={icon} size={24} />
        {title}
      </h2>
      {children(close)}
    </dialog>
  );
}

export const dialogActions = "mt-6 flex justify-end gap-2";
