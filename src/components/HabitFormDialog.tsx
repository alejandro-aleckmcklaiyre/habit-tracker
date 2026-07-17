"use client";

import { useState } from "react";
import { X } from "@phosphor-icons/react/dist/ssr";
import { HABIT_CATEGORIES, HABIT_ICONS, type Habit } from "@/lib/habits/types";

interface HabitFormDialogProps {
  mode: "create" | "edit";
  habit?: Habit;
  action: (formData: FormData) => void;
  trigger: React.ReactNode;
}

const CATEGORY_LABELS: Record<string, string> = {
  health: "Health",
  study: "Study",
  work: "Work",
  other: "Other",
};

/**
 * Shared add/edit form for a habit. Pre-fills from `habit` when in edit
 * mode, otherwise starts blank. Submits via the provided server action.
 */
export function HabitFormDialog({
  mode,
  habit,
  action,
  trigger,
}: HabitFormDialogProps) {
  const [open, setOpen] = useState(false);
  const [icon, setIcon] = useState(habit?.icon ?? HABIT_ICONS[0]);

  return (
    <>
      <span onClick={() => setOpen(true)}>{trigger}</span>

      {open && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="habit-form-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-zinc-900/10 bg-white p-6 dark:border-white/10 dark:bg-zinc-950">
            <div className="flex items-center justify-between">
              <h2 id="habit-form-title" className="text-lg font-semibold">
                {mode === "create" ? "Add habit" : "Edit habit"}
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="rounded-full p-1 text-zinc-500 transition-colors hover:bg-zinc-900/5 dark:hover:bg-white/5"
              >
                <X size={18} />
              </button>
            </div>

            <form
              action={(formData) => {
                action(formData);
                setOpen(false);
              }}
              className="mt-4 flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1.5">
                <label htmlFor="name" className="text-sm font-medium">
                  Name
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  defaultValue={habit?.name}
                  placeholder="Drink water"
                  className="rounded-lg border border-zinc-900/15 bg-transparent px-3 py-2 text-sm outline-none placeholder:text-zinc-400 focus:border-accent dark:border-white/15"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Icon</span>
                <input type="hidden" name="icon" value={icon} />
                <div className="grid grid-cols-6 gap-2">
                  {HABIT_ICONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setIcon(emoji)}
                      aria-pressed={icon === emoji}
                      aria-label={`Select icon ${emoji}`}
                      className={
                        icon === emoji
                          ? "flex h-10 w-10 items-center justify-center rounded-lg border-2 border-accent bg-accent/10 text-lg"
                          : "flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-900/10 text-lg transition-colors hover:bg-zinc-900/5 dark:border-white/10 dark:hover:bg-white/5"
                      }
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="category" className="text-sm font-medium">
                  Category
                </label>
                <select
                  id="category"
                  name="category"
                  defaultValue={habit?.category ?? "other"}
                  className="rounded-lg border border-zinc-900/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-accent dark:border-white/15"
                >
                  {HABIT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="targetPerDay" className="text-sm font-medium">
                  Target count per day
                </label>
                <input
                  id="targetPerDay"
                  name="targetPerDay"
                  type="number"
                  min={1}
                  required
                  defaultValue={habit?.targetPerDay ?? 1}
                  className="rounded-lg border border-zinc-900/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-accent dark:border-white/15"
                />
              </div>

              <div className="mt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-full border border-zinc-900/15 px-4 py-2.5 text-sm font-medium transition-colors hover:bg-zinc-900/5 dark:border-white/15 dark:hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-full bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground transition-transform active:scale-[0.98]"
                >
                  {mode === "create" ? "Add habit" : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
