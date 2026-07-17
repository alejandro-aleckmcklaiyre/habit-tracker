import type { Level } from "./level";

export type HabitCategory = "health" | "study" | "work" | "other";

export interface Habit {
  id: string;
  name: string;
  icon: string;
  category: HabitCategory;
  createdAt: string;
  targetPerDay: number;
}

export interface Entry {
  habitId: string;
  date: string;
  count: number;
  level: Level;
}

export const HABIT_CATEGORIES: readonly HabitCategory[] = [
  "health",
  "study",
  "work",
  "other",
];

export const HABIT_ICONS: readonly string[] = [
  "🏃",
  "💧",
  "📚",
  "🧘",
  "💪",
  "🥗",
  "😴",
  "✍️",
  "🎯",
  "💻",
  "🎨",
  "🧹",
];
