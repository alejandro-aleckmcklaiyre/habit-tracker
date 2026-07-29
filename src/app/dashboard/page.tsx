import { createClient } from "@/lib/supabase/server";
import { OverallHeatmap, type OverallHeatmapEntry } from "@/components/OverallHeatmap";
import { GhostMascot } from "@/components/GhostMascot";
import { TodayChecklist, type TodayChecklistEntry } from "@/components/TodayChecklist";
import { getOverallLevel } from "@/lib/habits/level";
import type { Habit, HabitCategory } from "@/lib/habits/types";
import { completeHabitToday } from "./actions";

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export default async function DashboardPage() {
  const supabase = await createClient();
  // Auth is already enforced by the shared dashboard layout, but we
  // still need the user id here to scope the habits query.
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return null;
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

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayIso = toISODate(today);

  // Today's count per habit, for the Today checklist.
  const todayCountByHabit = new Map<string, number>();

  // Aggregate: for each date, how many distinct habits had count > 0.
  const completedHabitsByDate = new Map<string, Set<string>>();

  for (const row of checkinRows ?? []) {
    const habit = habits.find((h) => h.id === row.habit_id);
    if (!habit) continue;

    if (row.date === todayIso) {
      todayCountByHabit.set(habit.id, row.count);
    }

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

  const todayEntries: TodayChecklistEntry[] = habits.map((habit) => ({
    habit,
    todayCount: todayCountByHabit.get(habit.id) ?? 0,
    onComplete: completeHabitToday.bind(null, habit.id, habit.targetPerDay),
  }));

  // Average level over the last 7 days, for the ghost mascot.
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

  const isAwake = Array.from(todayCountByHabit.values()).some(
    (count) => count > 0,
  );

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-6 py-10">
      <GhostMascot
        averageLevel={averageLevel}
        zeroDaysInWindow={zeroDaysInWindow}
        isAwake={isAwake}
      />

      <div className="flex flex-col items-center gap-3">
        <OverallHeatmap entries={overallEntries} days={7} />
      </div>

      <div className="mt-8">
        <TodayChecklist entries={todayEntries} />
      </div>
    </main>
  );
}
