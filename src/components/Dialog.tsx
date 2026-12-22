import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { animate, leave } from "../lib/motion";
import { closest } from "../lib/platform";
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
  children(close: (then?: () => void) => void): ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const close = async (then?: () => void) => {
    const element = dialog.current;
    if (!element || element.hasAttribute("data-leaving")) return;
    await leave(element);
    element.close();
    then?.();
  };

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element || element.open) return;
    const opener = closest(document.activeElement, "button")?.getBoundingClientRect();
    element.showModal();
    const box = element.getBoundingClientRect();
    const x = opener ? opener.x + opener.width / 2 - box.x - box.width / 2 : 0;
    const y = opener ? opener.y + opener.height / 2 - box.y - box.height / 2 : 0;
    animate(
      element,
      [
        { opacity: 0, transform: `translate(${x}px, ${y}px) scale(0.3, 0.2)` },
        { opacity: 1, offset: 0.14 },
        { opacity: 1, transform: "none" },
      ],
      560,
      "soft",
    );
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        void close();
      }}
      onClick={(event) => event.target === event.currentTarget && void close()}
      className="floating-panel m-auto w-[min(380px,calc(100%-2rem))] rounded-3xl p-5 text-fg backdrop:animate-dim-in backdrop:bg-black/35 data-leaving:animate-sink data-leaving:backdrop:animate-fade-out"
    >
      <h2 id={titleId} className="flex items-center gap-2 text-base font-semibold">
        <Icon name={icon} size={24} />
        {title}
      </h2>
      {children((then) => void close(then))}
    </dialog>
  );
}

export const dialogActions = "mt-6 flex justify-end gap-2";
