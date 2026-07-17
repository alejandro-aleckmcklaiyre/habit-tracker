"use client";

import { useState } from "react";

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel?: string;
  action: () => void;
  trigger: React.ReactNode;
}

/**
 * Generic confirm-before-destructive-action dialog. Used for habit
 * deletion, but kept generic so it can be reused elsewhere.
 */
export function ConfirmDialog({
  title,
  description,
  confirmLabel = "Delete",
  action,
  trigger,
}: ConfirmDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <span onClick={() => setOpen(true)}>{trigger}</span>

      {open && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 px-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-zinc-900/10 bg-white p-6 dark:border-white/10 dark:bg-zinc-950">
            <h2 id="confirm-dialog-title" className="text-lg font-semibold">
              {title}
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
              {description}
            </p>

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-full border border-zinc-900/15 px-4 py-2.5 text-sm font-medium transition-colors hover:bg-zinc-900/5 dark:border-white/15 dark:hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  action();
                  setOpen(false);
                }}
                className="flex-1 rounded-full bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition-transform active:scale-[0.98]"
              >
                {confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
