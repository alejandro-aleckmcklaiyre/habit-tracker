"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getLevelFromCount } from "@/lib/habits/level";
import type { HabitCategory } from "@/lib/habits/types";

const VALID_CATEGORIES: readonly HabitCategory[] = [
  "health",
  "study",
  "work",
  "other",
];

function parseHabitForm(formData: FormData) {
  const name = formData.get("name");
  const icon = formData.get("icon");
  const category = formData.get("category");
  const targetPerDay = formData.get("targetPerDay");

  if (
    typeof name !== "string" ||
    name.trim().length === 0 ||
    typeof icon !== "string" ||
    icon.trim().length === 0 ||
    typeof category !== "string" ||
    !VALID_CATEGORIES.includes(category as HabitCategory) ||
    typeof targetPerDay !== "string"
  ) {
    return null;
  }

  const target = Number.parseInt(targetPerDay, 10);
  if (!Number.isFinite(target) || target <= 0) {
    return null;
  }

  return {
    name: name.trim(),
    icon: icon.trim(),
    category: category as HabitCategory,
    targetPerDay: target,
  };
}

export async function createHabit(formData: FormData) {
  const parsed = parseHabitForm(formData);
  if (!parsed) {
    redirect("/dashboard?error=Please fill in every field correctly.");
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { error } = await supabase.from("habits").insert({
    owner_id: user.id,
    name: parsed.name,
    icon: parsed.icon,
    category: parsed.category,
    target_per_day: parsed.targetPerDay,
  });

  if (error) {
    redirect(`/dashboard?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/dashboard");
}

export async function updateHabit(habitId: string, formData: FormData) {
  const parsed = parseHabitForm(formData);
  if (!parsed) {
    redirect("/dashboard?error=Please fill in every field correctly.");
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { error } = await supabase
    .from("habits")
    .update({
      name: parsed.name,
      icon: parsed.icon,
      category: parsed.category,
      target_per_day: parsed.targetPerDay,
    })
    .eq("id", habitId)
    .eq("owner_id", user.id);

  if (error) {
    redirect(`/dashboard?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/dashboard");
}

export async function deleteHabit(habitId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { error } = await supabase
    .from("habits")
    .delete()
    .eq("id", habitId)
    .eq("owner_id", user.id);

  if (error) {
    redirect(`/dashboard?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/dashboard");
}

/**
 * Increments today's completion count for a habit, recalculates the
 * derived level, and upserts the entry row for today.
 */
export async function completeHabitToday(habitId: string, targetPerDay: number) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const today = new Date().toISOString().slice(0, 10);

  const { data: existing } = await supabase
    .from("checkins")
    .select("id, count")
    .eq("habit_id", habitId)
    .eq("date", today)
    .maybeSingle();

  const nextCount = (existing?.count ?? 0) + 1;
  // Level is derived, not stored separately; getLevelFromCount computes
  // it wherever entries are read for display.
  getLevelFromCount(nextCount, targetPerDay);

  if (existing) {
    const { error } = await supabase
      .from("checkins")
      .update({ count: nextCount })
      .eq("id", existing.id);

    if (error) {
      redirect(`/dashboard?error=${encodeURIComponent(error.message)}`);
    }
  } else {
    const { error } = await supabase.from("checkins").insert({
      habit_id: habitId,
      user_id: user.id,
      date: today,
      count: nextCount,
    });

    if (error) {
      redirect(`/dashboard?error=${encodeURIComponent(error.message)}`);
    }
  }

  revalidatePath("/dashboard");
}
