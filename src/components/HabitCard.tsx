"use client";

import { Flame, PencilSimple, Trash } from "@phosphor-icons/react/dist/ssr";
import { HabitFormDialog } from "./HabitFormDialog";
import { ConfirmDialog } from "./ConfirmDialog";
import type { Habit } from "@/lib/habits/types";

interface HabitCardProps {
  habit: Habit;
  streak: number;
  onComplete: () => void;
  onEdit: (formData: FormData) => void;
  onDelete: () => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  health: "Health",
  study: "Study",
  work: "Work",
  other: "Other",
};

export function HabitCard({
  habit,
  streak,
  onComplete,
  onEdit,
  onDelete,
}: HabitCardProps) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-zinc-900/10 bg-white p-5 dark:border-white/10 dark:bg-zinc-950">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-xl dark:bg-zinc-900">
            {habit.icon}
          </span>
          <div>
            <h3 className="font-semibold leading-tight">{habit.name}</h3>
            <span className="text-xs text-zinc-500">
              {CATEGORY_LABELS[habit.category]}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <HabitFormDialog
            mode="edit"
            habit={habit}
            action={onEdit}
            trigger={
              <button
                type="button"
                aria-label={`Edit ${habit.name}`}
                className="rounded-full p-2 text-zinc-500 transition-colors hover:bg-zinc-900/5 dark:hover:bg-white/5"
              >
                <PencilSimple size={16} />
              </button>
            }
          />
          <ConfirmDialog
            title="Delete habit"
            description={`This removes "${habit.name}" and its full check-in history. This can't be undone.`}
            action={onDelete}
            trigger={
              <button
                type="button"
                aria-label={`Delete ${habit.name}`}
                className="rounded-full p-2 text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950 dark:hover:text-red-400"
              >
                <Trash size={16} />
              </button>
            }
          />
        </div>
      </div>

      <div className="flex items-center gap-1.5 text-sm font-medium">
        <Flame weight="fill" size={16} className="text-accent" />
        {streak} day{streak === 1 ? "" : "s"}
      </div>

      <button
        type="button"
        onClick={onComplete}
        className="mt-1 inline-flex items-center justify-center rounded-full bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground transition-transform active:scale-[0.98]"
      >
        Mark done ({habit.targetPerDay > 1 ? `+1 of ${habit.targetPerDay}` : "today"})
      </button>
    </div>
  );
}
