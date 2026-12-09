import { useEffect, useId, useRef, type ReactNode } from "react";

export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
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
      className="m-auto w-[min(380px,calc(100%-2rem))] animate-rise-in rounded-2xl border border-line bg-surface p-5 text-fg shadow-float backdrop:animate-fade-in backdrop:bg-black/35"
    >
      <h2 id={titleId} className="text-base font-semibold">
        {title}
      </h2>
      {children(close)}
    </dialog>
  );
}

export const dialogActions = "mt-6 flex justify-end gap-2";
