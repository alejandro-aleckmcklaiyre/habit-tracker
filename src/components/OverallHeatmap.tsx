"use client";

import { useMemo, useState } from "react";
import { LEVEL_COLORS, type Level } from "@/lib/habits/level";

export interface OverallHeatmapEntry {
  date: string; // ISO date, e.g. "2026-07-17"
  level: Level;
  completedCount: number;
  totalHabits: number;
}

export interface OverallHeatmapProps {
  entries: OverallHeatmapEntry[];
  /** Full grid width in weeks. Ignored when `days` is set. Default 12. */
  weeks?: number;
  /**
   * If set, renders a single-row strip of the most recent N days
   * (ending today) instead of the 7-row x weeks grid. Used for the
   * compact Home page preview.
   */
  days?: number;
}

const CELL_SIZE = 12;
const CELL_GAP = 2;
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/**
 * Builds a 7 x weeks grid of dates ending today, starting on a Sunday so
 * columns align to full weeks. Missing dates are filled with level 0.
 */
function buildGrid(
  entries: OverallHeatmapEntry[],
  weeks: number,
): OverallHeatmapEntry[][] {
  const entryMap = new Map(entries.map((e) => [e.date, e]));

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const daysUntilSaturday = 6 - today.getDay();
  const gridEnd = new Date(today);
  gridEnd.setDate(gridEnd.getDate() + daysUntilSaturday);

  const totalDays = weeks * 7;
  const gridStart = new Date(gridEnd);
  gridStart.setDate(gridStart.getDate() - totalDays + 1);

  const columns: OverallHeatmapEntry[][] = [];

  for (let week = 0; week < weeks; week++) {
    const column: OverallHeatmapEntry[] = [];
    for (let day = 0; day < 7; day++) {
      const cellDate = new Date(gridStart);
      cellDate.setDate(cellDate.getDate() + week * 7 + day);
      const iso = toISODate(cellDate);
      const entry = entryMap.get(iso);
      column.push({
        date: iso,
        level: entry?.level ?? 0,
        completedCount: entry?.completedCount ?? 0,
        totalHabits: entry?.totalHabits ?? 0,
      });
    }
    columns.push(column);
  }

  return columns;
}

function formatDateLabel(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Builds a flat, single-row list of the most recent `days` dates ending
 * today. Missing dates are filled with level 0, same as buildGrid.
 */
function buildStrip(
  entries: OverallHeatmapEntry[],
  days: number,
): OverallHeatmapEntry[] {
  const entryMap = new Map(entries.map((e) => [e.date, e]));

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const stripStart = new Date(today);
  stripStart.setDate(stripStart.getDate() - days + 1);

  const cells: OverallHeatmapEntry[] = [];
  for (let i = 0; i < days; i++) {
    const cellDate = new Date(stripStart);
    cellDate.setDate(cellDate.getDate() + i);
    const iso = toISODate(cellDate);
    const entry = entryMap.get(iso);
    cells.push({
      date: iso,
      level: entry?.level ?? 0,
      completedCount: entry?.completedCount ?? 0,
      totalHabits: entry?.totalHabits ?? 0,
    });
  }

  return cells;
}

/**
 * GitHub-style heatmap aggregating ALL habits into a single grid. Purely
 * presentational: takes entries as props only, no habit-store access.
 * Each cell represents the fraction of habits completed that day
 * (see getOverallLevel), not any single habit's count.
 */
export function OverallHeatmap({ entries, weeks = 12, days }: OverallHeatmapProps) {
  const isCompact = typeof days === "number";

  const grid = useMemo(
    () => (isCompact ? null : buildGrid(entries, weeks)),
    [entries, weeks, isCompact],
  );
  const strip = useMemo(
    () => (isCompact ? buildStrip(entries, days!) : null),
    [entries, days, isCompact],
  );

  const [hovered, setHovered] = useState<{
    date: string;
    completedCount: number;
    totalHabits: number;
    x: number;
    y: number;
  } | null>(null);

  const handleCellHover = (
    cell: OverallHeatmapEntry,
    target: HTMLElement,
  ) => {
    const rect = target.getBoundingClientRect();
    setHovered({
      date: cell.date,
      completedCount: cell.completedCount,
      totalHabits: cell.totalHabits,
      x: rect.left + rect.width / 2,
      y: rect.top,
    });
  };

  return (
    <div className="inline-flex flex-col gap-2">
      {isCompact ? (
        <div
          className="flex"
          style={{ gap: CELL_GAP }}
          role="img"
          aria-label={`Overall habit activity, last ${days} days`}
        >
          {strip!.map((cell) => (
            <button
              key={cell.date}
              type="button"
              aria-label={`${formatDateLabel(cell.date)}: ${cell.completedCount} of ${cell.totalHabits} habits`}
              onMouseEnter={(e) => handleCellHover(cell, e.currentTarget)}
              onMouseLeave={() => setHovered(null)}
              onFocus={(e) => handleCellHover(cell, e.currentTarget)}
              onBlur={() => setHovered(null)}
              className="h-2 flex-1 rounded-full transition-transform hover:scale-110 focus:outline-2 focus:outline-offset-1 focus:outline-accent"
              style={{ backgroundColor: LEVEL_COLORS[cell.level] }}
            />
          ))}
        </div>
      ) : (
        <div
          className="relative flex"
          style={{ gap: CELL_GAP }}
          role="img"
          aria-label={`Overall habit heatmap, ${weeks} weeks`}
        >
          <div
            className="flex flex-col text-[10px] text-zinc-500 dark:text-zinc-500"
            style={{ gap: CELL_GAP }}
          >
            {DAY_LABELS.map((label, i) => (
              <span
                key={label}
                style={{ height: CELL_SIZE, lineHeight: `${CELL_SIZE}px` }}
                className={i % 2 === 0 ? "opacity-0" : ""}
              >
                {label.slice(0, 3)}
              </span>
            ))}
          </div>

          <div className="flex" style={{ gap: CELL_GAP }}>
            {grid!.map((column, weekIdx) => (
              <div
                key={weekIdx}
                className="flex flex-col"
                style={{ gap: CELL_GAP }}
              >
                {column.map((cell) => (
                  <button
                    key={cell.date}
                    type="button"
                    aria-label={`${formatDateLabel(cell.date)}: ${cell.completedCount} of ${cell.totalHabits} habits`}
                    onMouseEnter={(e) => handleCellHover(cell, e.currentTarget)}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={(e) => handleCellHover(cell, e.currentTarget)}
                    onBlur={() => setHovered(null)}
                    className="rounded-[3px] transition-transform hover:scale-110 focus:outline-2 focus:outline-offset-1 focus:outline-accent"
                    style={{
                      width: CELL_SIZE,
                      height: CELL_SIZE,
                      backgroundColor: LEVEL_COLORS[cell.level],
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {hovered && (
        <div
          className="fixed z-50 -translate-x-1/2 -translate-y-full rounded-md bg-zinc-900 px-2 py-1 text-xs whitespace-nowrap text-zinc-50 shadow-lg"
          style={{ left: hovered.x, top: hovered.y - 6 }}
        >
          {formatDateLabel(hovered.date)}
          {" · "}
          {hovered.completedCount} of {hovered.totalHabits} habits
        </div>
      )}

      {!isCompact && (
        <div className="flex items-center gap-1.5 text-[10px] text-zinc-500">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((level) => (
            <span
              key={level}
              className="rounded-[3px]"
              style={{
                width: CELL_SIZE,
                height: CELL_SIZE,
                backgroundColor: LEVEL_COLORS[level],
              }}
            />
          ))}
          <span>More</span>
        </div>
      )}
    </div>
  );
}
