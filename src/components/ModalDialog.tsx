"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  maxWidthClass?: string;
}

export function ModalDialog({
  open,
  onClose,
  title,
  description,
  children,
  maxWidthClass = "max-w-lg",
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      className={`m-auto w-[calc(100%-1.5rem)] ${maxWidthClass} rounded-[6px] border border-[var(--color-rule)] border-t-4 border-t-[var(--color-accent-blue)] bg-[var(--color-surface)] p-0 text-[var(--color-ink)] shadow-xl focus:outline-none`}
    >
      <div className="flex items-start justify-between gap-4 border-b border-[var(--color-rule)] bg-[var(--color-paper-2)] px-5 py-3.5">
        <div>
          <h2 id={titleId} className="font-display text-xl font-bold text-[var(--color-ink)]">
            {title}
          </h2>
          {description ? (
            <p className="mt-0.5 text-sm text-[var(--color-muted)]">{description}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar janela"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[6px] border border-[var(--color-rule)] bg-white text-[var(--color-ink-2)] hover:bg-[var(--color-paper)]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className="max-h-[80dvh] overflow-y-auto px-5 py-4">{children}</div>
    </dialog>
  );
}
