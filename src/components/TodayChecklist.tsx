import { CheckCircle } from "@/components/icons";
import type { Habit } from "@/lib/habits/types";

export interface TodayChecklistEntry {
  habit: Habit;
  todayCount: number;
  /** Bound completeHabitToday server action for this habit. */
  onComplete: (formData: FormData) => void;
}

interface TodayChecklistProps {
  entries: TodayChecklistEntry[];
}

/**
 * "Today" card on the Home page: one row per active habit, showing
 * whether it's been checked in today and the completion fraction
 * (e.g. "6 of 6", "0 of 1"). Clicking a row marks that habit done for
 * today, same +1-per-click behavior as the Habits page's "Mark done"
 * button — reuses the same completeHabitToday server action, no new
 * data logic. Plain <form action> per row, no client component needed.
 */
export function TodayChecklist({ entries }: TodayChecklistProps) {
  return (
    <div className="rounded-2xl border border-zinc-900/10 bg-white p-5 dark:border-white/10 dark:bg-zinc-950">
      <h2 className="text-sm font-medium text-zinc-500">Today</h2>

      {entries.length === 0 ? (
        <p className="mt-3 text-sm text-zinc-500">
          No habits yet. Add one from the Habits tab.
        </p>
      ) : (
        <ul className="mt-3 flex flex-col divide-y divide-zinc-900/10 dark:divide-white/10">
          {entries.map(({ habit, todayCount, onComplete }) => {
            const done = todayCount > 0;
            return (
              <li key={habit.id} className="first:pt-0 last:pb-0">
                <form action={onComplete}>
                  <button
                    type="submit"
                    aria-label={`Mark ${habit.name} done, currently ${todayCount} of ${habit.targetPerDay}`}
                    className="flex w-full items-center justify-between gap-3 rounded-lg py-3 text-left transition-colors hover:bg-zinc-900/5 dark:hover:bg-white/5"
                  >
                    <div className="flex items-center gap-3">
                      {done ? (
                        <CheckCircle
                          weight="fill"
                          size={22}
                          className="text-accent"
                        />
                      ) : (
                        <span
                          aria-hidden
                          className="h-[22px] w-[22px] rounded-full border-2 border-zinc-900/20 dark:border-white/20"
                        />
                      )}
                      <span className="text-sm font-medium">
                        {habit.name}
                      </span>
                    </div>
                    <span className="text-sm text-zinc-500">
                      {todayCount} of {habit.targetPerDay}
                    </span>
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
