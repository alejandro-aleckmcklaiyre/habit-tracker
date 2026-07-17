import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Flame, Plus, SignOut } from "@phosphor-icons/react/dist/ssr";
import { HabitFormDialog } from "@/components/HabitFormDialog";
import { HabitCard } from "@/components/HabitCard";
import { OverallHeatmap, type OverallHeatmapEntry } from "@/components/OverallHeatmap";
import { GhostMascot } from "@/components/GhostMascot";
import { getOverallLevel } from "@/lib/habits/level";
import { getCurrentStreak } from "@/lib/habits/streak";
import type { Habit, HabitCategory } from "@/lib/habits/types";
import { createHabit, updateHabit, deleteHabit, completeHabitToday } from "./actions";

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: habitRows } = await supabase
    .from("habits")
    .select("*")
    .eq("owner_id", user.id)
    .eq("is_archived", false)
    .order("created_at", { ascending: true });

  const habits: Habit[] = (habitRows ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    icon: row.icon ?? "🎯",
    category: (row.category ?? "other") as HabitCategory,
    createdAt: row.created_at,
    targetPerDay: row.target_per_day,
  }));

  const habitIds = habits.map((h) => h.id);
  const totalHabits = habits.length;

  const { data: checkinRows } =
    habitIds.length > 0
      ? await supabase
          .from("checkins")
          .select("habit_id, date, count")
          .in("habit_id", habitIds)
      : { data: [] };

  // Per-habit raw entries (for streak calculation only, no per-card heatmap).
  const rawEntriesByHabit = new Map<
    string,
    { date: string; count: number }[]
  >();
  for (const habit of habits) {
    rawEntriesByHabit.set(habit.id, []);
  }

  // Aggregate: for each date, how many distinct habits had count > 0.
  const completedHabitsByDate = new Map<string, Set<string>>();

  for (const row of checkinRows ?? []) {
    const habit = habits.find((h) => h.id === row.habit_id);
    if (!habit) continue;

    rawEntriesByHabit.get(habit.id)!.push({ date: row.date, count: row.count });

    if (row.count > 0) {
      if (!completedHabitsByDate.has(row.date)) {
        completedHabitsByDate.set(row.date, new Set());
      }
      completedHabitsByDate.get(row.date)!.add(habit.id);
    }
  }

  const overallEntries: OverallHeatmapEntry[] = Array.from(
    completedHabitsByDate.entries(),
  ).map(([date, habitSet]) => ({
    date,
    completedCount: habitSet.size,
    totalHabits,
    level: getOverallLevel(habitSet.size, totalHabits),
  }));

  // Average level over the last 7 days, for the ghost mascot.
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const last7Levels: number[] = [];
  let zeroDaysInWindow = 0;

  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const iso = toISODate(d);
    const completedCount = completedHabitsByDate.get(iso)?.size ?? 0;
    const level = getOverallLevel(completedCount, totalHabits);
    last7Levels.push(level);
    if (level === 0) zeroDaysInWindow += 1;
  }

  const averageLevel =
    last7Levels.length > 0
      ? last7Levels.reduce((sum, l) => sum + l, 0) / last7Levels.length
      : 0;

  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-6">
        <div className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          <Flame weight="fill" size={18} className="text-accent" />
          Streakful
        </div>
        <form action="/logout" method="post">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-900/15 px-4 py-2 text-sm font-medium transition-colors hover:bg-zinc-900/5 dark:border-white/15 dark:hover:bg-white/5"
          >
            <SignOut size={16} />
            Log out
          </button>
        </form>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-10">
        <GhostMascot averageLevel={averageLevel} zeroDaysInWindow={zeroDaysInWindow} />

        <div className="flex flex-col items-center gap-3">
          <OverallHeatmap entries={overallEntries} weeks={12} />
        </div>

        <div className="mt-12 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Your habits
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Signed in as {user.email}
            </p>
          </div>

          <HabitFormDialog
            mode="create"
            action={createHabit}
            trigger={
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground transition-transform active:scale-[0.98]"
              >
                <Plus size={16} />
                Add habit
              </button>
            }
          />
        </div>

        {habits.length === 0 ? (
          <div className="mt-10 flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-zinc-900/15 py-20 text-center dark:border-white/15">
            <Flame size={28} className="text-zinc-400 dark:text-zinc-600" />
            <p className="text-zinc-600 dark:text-zinc-400">
              No habits yet. Add your first one to start a streak.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
            {habits.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                streak={getCurrentStreak(rawEntriesByHabit.get(habit.id) ?? [])}
                onComplete={completeHabitToday.bind(null, habit.id, habit.targetPerDay)}
                onEdit={updateHabit.bind(null, habit.id)}
                onDelete={deleteHabit.bind(null, habit.id)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
