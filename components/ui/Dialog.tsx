"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** The browser's own dialog: it keeps the keyboard inside, closes with Escape and gives the focus back. */
export default function Dialog({
  label,
  onClose,
  className,
  children
}: {
  label: string;
  onClose: () => void;
  className?: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
      node?.close();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => event.target === dialog.current && onClose()}
      className={cn(
        "m-auto w-[calc(100%-2rem)] max-w-sm max-h-[90dvh] rounded-2xl border border-gray-200 bg-white p-0 text-gray-900 shadow-xl backdrop:bg-black/40",
        className
      )}
    >
      {children}
    </dialog>
  );
}

/** Asks before something that cannot be undone. */
export function ConfirmDialog({
  title,
  text,
  action,
  busy = false,
  isDangerous = false,
  onConfirm,
  onClose
}: {
  title: string;
  text: ReactNode;
  action: string;
  busy?: boolean;
  isDangerous?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog label={title} onClose={busy ? () => {} : onClose}>
      <div className="p-5 sm:p-6">
        <h2 className="text-lg font-bold mb-2">{title}</h2>
        <div className="text-sm text-gray-600 mb-5">{text}</div>
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={cn(
              "px-4 py-2 rounded-lg text-white text-sm font-semibold disabled:opacity-60",
              isDangerous ? "bg-red-700 hover:bg-red-800" : "bg-[#266000] hover:bg-[#1f4f00]"
            )}
          >
            {busy ? "One moment..." : action}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
