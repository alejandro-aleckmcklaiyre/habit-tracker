/**
 * Shared level derivation for habit entries.
 *
 * Level scale (0-4):
 *   0 completions            -> 0
 *   1 completion             -> 1
 *   2-3 completions          -> 2
 *   4-5 completions          -> 3
 *   count >= target          -> 4
 *
 * The target check takes priority once count reaches the habit's
 * target_per_day, so a habit with target 1 still reaches level 4 at 1
 * completion, while a habit with a higher target follows the banded
 * scale below it.
 */
export function getLevelFromCount(count: number, target: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (target > 0 && count >= target) return 4;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 5) return 3;
  return 4;
}

/**
 * Aggregate level across all habits for a single date, used by
 * OverallHeatmap. Based on the fraction of habits completed that day,
 * not on any single habit's count.
 *
 *   0 completed             -> 0
 *   < 50% of habits done    -> 1
 *   50-75%                  -> 2
 *   75-99%                  -> 3
 *   100% (all habits done)  -> 4
 */
export function getOverallLevel(
  completedCount: number,
  totalHabits: number,
): 0 | 1 | 2 | 3 | 4 {
  if (totalHabits <= 0 || completedCount <= 0) return 0;

  const fraction = completedCount / totalHabits;

  if (fraction >= 1) return 4;
  if (fraction >= 0.75) return 3;
  if (fraction >= 0.5) return 2;
  return 1;
}

export const LEVEL_COLORS = {
  0: "#161b22",
  1: "#0e4429",
  2: "#006d32",
  3: "#26a641",
  4: "#39d353",
} as const;

export type Level = 0 | 1 | 2 | 3 | 4;
