# Multi-page restructure: Home / Habits / Stats

Guide and phase plan for splitting the single `/dashboard` page into three
pages (Home, Habits, Stats) sharing a top nav. Reference UI screenshots
provided by the user are described inline per page. This is a UI/routing
reorganization — no changes to the data model or existing server actions.

Branching strategy: sequential branches off `main`, one PR per phase,
reviewed via diff before merge. This keeps each deploy small and
revertable on Vercel if something breaks.

```
main → feat/home-page   → merge → main
main → feat/habits-page → merge → main
main → feat/stats-page  → merge → main
```

## Ground rules (apply to every phase)

- **Do not modify** `createHabit`, `updateHabit`, `deleteHabit`,
  `completeHabitToday` (in `src/app/dashboard/actions.ts`),
  `getCurrentStreak` (`src/lib/habits/streak.ts`), `getLevelFromCount` /
  `getOverallLevel` (`src/lib/habits/level.ts`). These are data logic,
  untouched by this restructure.
- **Design tokens, unchanged:** amber accent (`#b45309` light /
  `#f59e0b` dark via `var(--accent)` / `var(--accent-foreground)`),
  `rounded-full` buttons, `rounded-2xl` cards, `rounded-lg` inputs,
  Phosphor icons only via `src/components/icons.tsx` (add new icons
  there, never import Phosphor ad hoc in a page/component).
- **Route slug decision:** keep `/dashboard` as the Home route. This
  avoids touching `protectedPaths` in `src/lib/supabase/middleware.ts`
  (currently `["/dashboard", "/reset-password"]`) or `proxy.ts`'s
  matcher — zero auth-flow risk. `/dashboard/habits` and
  `/dashboard/stats` are new sub-routes, already covered by the
  `startsWith("/dashboard")` check in `middleware.ts`, so no proxy
  changes needed at all in any phase.

---

## Phase 1 — Home page (nav + refactor)

**Branch:** `feat/home-page`
**Commits:** `feat: Add top navigation` → `refactor: Refactor home page`

### Reference UI (screenshot 1: Home)

- Top bar: 🔥 **Streakful** wordmark (left), nav tabs **Home / Habits /
  Stats** (center-left), active tab (**Home**) in amber with an amber
  underline, inactive tabs in muted gray
- Centered ghost mascot (unchanged component)
- Caption under ghost: *"Keeping steady — nice work this week"* — a
  short dynamic message, not currently in `GhostMascot`
- A compact **7-cell horizontal strip** (not the full grid) directly
  under the caption — this is the shrunk `OverallHeatmap`
- A card below titled **"Today"** listing habits with:
  - Filled amber circle + checkmark if done today, empty outlined
    circle if not
  - Habit name (bold)
  - Right-aligned fraction, e.g. "6 of 6", "0 of 1"

### Commit 1: `feat: Add top navigation`

- `src/components/TopNav.tsx` (new) — client or server component
  rendering the wordmark + 3 tabs. Use `usePathname()` (client) to
  determine the active tab: highlight **Home** for `/dashboard` exactly,
  **Habits** for paths starting with `/dashboard/habits`, **Stats** for
  paths starting with `/dashboard/stats`. Active tab: `text-accent` +
  `border-b-2 border-accent`. Inactive: `text-zinc-500`.
- `src/app/(app)/layout.tsx` (new) — auth check (redirect to `/login` if
  no user, same pattern as current `dashboard/page.tsx`), renders
  `TopNav` + the existing Log out form + `{children}`. Route group
  `(app)` does not add a URL segment, so this layout can wrap
  `/dashboard`, `/dashboard/habits`, `/dashboard/stats` without moving
  those folders into `(app)` unless you want the physical file tree to
  reflect it (optional, not required for the group to apply — Next.js
  route groups apply to sibling folders at the same level, so confirm
  during implementation whether `dashboard/` needs to move under
  `(app)/` or whether `(app)` should wrap at the `app/` root; call this
  out in the PR description since it affects the file tree, not just
  new files).
- Placeholder pages so routes resolve immediately (avoids a broken nav
  link mid-phase):
  - `src/app/dashboard/habits/page.tsx` — minimal "Coming in phase 2"
    placeholder, deleted/replaced in Phase 2
  - `src/app/dashboard/stats/page.tsx` — same, replaced in Phase 3

### Commit 2: `refactor: Refactor home page`

- **`OverallHeatmap` prop addition** (backward compatible):
  ```ts
  export interface OverallHeatmapProps {
    entries: OverallHeatmapEntry[];
    weeks?: number;   // existing, default 12
    days?: number;    // new — if set, overrides weeks and renders a
                       // single-row N-day strip instead of a grid
  }
  ```
  When `days` is set, render one row of `days` cells (most recent N
  days ending today) instead of the 7×weeks grid — this matches the
  screenshot's flat 7-cell strip. Keep `weeks` untouched for Stats
  (Phase 3) reuse. Do not fork the component; branch the render logic
  on whether `days` is provided.
- **`src/components/TodayChecklist.tsx`** (new) — props: `habits:
  Habit[]`, `todayCounts: Map<habitId, number>` (or equivalent plain
  object). Renders the "Today" card: filled/empty circle based on
  `count > 0`, habit name, `"{count} of {targetPerDay}"` right-aligned.
  No new query — derive `todayCounts` from the same `checkinRows` the
  page already fetches, filtered to today's date.
- **`src/app/dashboard/page.tsx` rewrite:**
  - Keep: auth check, `GhostMascot`, the habit/checkin fetch logic
  - Change: `OverallHeatmap` call to `days={7}` instead of `weeks={12}`
  - Add: `TodayChecklist` below the heatmap
  - Remove: the "Your habits" header, "Add habit" button, `HabitCard`
    grid, and empty-state block — all of it moves to Phase 2's Habits
    page
  - Optional (matches screenshot but not in original prompt): a short
    dynamic caption above the heatmap, e.g. derived from
    `zeroDaysInWindow`/`averageLevel` ("Keeping steady — nice work this
    week" / a lower-energy variant when the ghost is sad). Flag this in
    the PR as an addition beyond the original spec, confirm before
    keeping it.

**Review checklist before merging:** nav renders on all three routes,
active-tab styling correct on each, Home no longer shows the habit list,
`/dashboard/habits` and `/dashboard/stats` resolve without 404,
`npm run build` + `npm run lint` clean.

---

## Phase 2 — Habits page

**Branch:** `feat/habits-page`

### Reference UI (screenshot 2: Habits)

- Top bar same as Home, **Habits** tab active; **"+ Add habit"** button
  now lives top-right of the bar (moved from where it was on the old
  dashboard)
- Filter chip row: **All** (active, filled amber pill) / Health / Study
  / Work / Other (inactive, dark gray pills)
- 2-column card grid, each card:
  - Small colored icon-in-square (top-left) + habit name (bold) +
    category label underneath (matches existing `HabitCard` layout)
  - Edit (pencil) + delete (trash) icons top-right (existing)
  - 🔥 streak count (existing)
  - **New:** thin progress bar directly under the streak line
  - **"Mark done"** button, existing, but label now shows the count
    inline as in current code (e.g. "Mark done (6 of 6)", "Mark done
    (3 of 5)", "Mark done (today)" when target is 1)

### Implementation

- Delete the Phase 1 placeholder `src/app/dashboard/habits/page.tsx`,
  replace with the real page. Move the habit-fetching logic, the
  `HabitFormDialog` "Add habit" trigger, and the `HabitCard` grid + empty
  state from the old `dashboard/page.tsx` (already removed there in
  Phase 1) into this file essentially unchanged.
- **"Add habit" button placement:** per the screenshot it sits in the
  top bar area, not inline with an "Your habits" heading. Decide: either
  keep it in the page body near a heading, or lift it into `TopNav`
  conditionally rendered only on the Habits route. Recommend keeping it
  in the Habits page body (simpler, no coupling between `TopNav` and a
  specific page's actions) unless the screenshot's exact position is a
  hard requirement — flag this choice in the PR.
- **Category filter chips:** client-side only, no new query. Add a
  small client component (e.g. inline `"use client"` wrapper or a new
  `CategoryFilter.tsx`) holding `selectedCategory` state
  (`HabitCategory | "all"`), filtering the already-fetched `habits`
  array before rendering `HabitCard`s. Reuse `HABIT_CATEGORIES` from
  `src/lib/habits/types.ts` for the chip list, plus an "All" option.
- **Per-card progress bar:** `HabitCard` needs a new prop, e.g.
  `todayCount: number`, to compute `width: {(todayCount /
  habit.targetPerDay) * 100}%`. This requires passing today's count
  from the page (same `checkinRows` data already used for streak calc
  — filter to today's date per habit, same pattern as Phase 1's
  `TodayChecklist`). Bar container: `h-1.5 rounded-full bg-zinc-900/10
  dark:bg-white/10`; fill: `h-full rounded-full bg-accent`, capped at
  100% width even if `todayCount > targetPerDay`.

**Review checklist before merging:** filters work and reset correctly,
progress bar reflects real count/target ratio, existing CRUD (add/edit/
delete/mark done) behaves identically to before the move, `npm run
build` + `npm run lint` clean.

---

## Phase 3 — Stats page

**Branch:** `feat/stats-page`

### Reference UI (screenshot 3: Stats)

- Top bar same, **Stats** tab active, no action button
- Row of 3 stat cards: **Current streak** (amber value, "12 days"),
  **Best streak** ("21 days"), **Total check-ins** ("184")
- Card: **"Habits completed this week"** — vertical bar chart, 7 bars
  (Mon–Sun), amber bars, varying heights
- Row of 4 **completion rings** (circular progress), one per category
  (Health 75%, Study 40%, Work 85%, Other 20%), amber arc on dark track,
  percentage in the center, category label underneath
- Full 7×12 `OverallHeatmap` grid (not shown in the cropped screenshot
  but specified in the original prompt as reused here at full size)

### New dependency: recharts

**Not currently installed** (checked `package.json` — only
`@phosphor-icons/react`, `@supabase/ssr`, `@supabase/supabase-js`,
`next`, `react`, `react-dom`). Adding `recharts` is a new production
dependency — confirm before installing. Pin an exact version rather than
a caret range, consistent with how other deps are already pinned loosely
via `^` in this project (match existing convention unless you want
stricter pinning — call this out, don't decide silently).

### `src/lib/habits/stats.ts` (new module)

Signatures to implement, operating on already-fetched `habits` +
`checkins` data (no new Supabase queries beyond what the page already
needs — same fetch shape as `dashboard/page.tsx` and `habits/page.tsx`):

- `getBestStreak(entries: {date, count}[]): number` — longest historical
  run of consecutive completed days, same walking logic as
  `getCurrentStreak` in `streak.ts` but scanning the full history
  instead of just backward from today. Consider whether this takes a
  single habit's entries or the aggregated per-day "any habit done"
  set — the screenshot shows one "Best streak" number, not per-habit,
  so it should likely operate on the same aggregated
  `completedHabitsByDate` shape `OverallHeatmap` already consumes.
  Confirm this reading before implementing.
- `getTotalCheckins(checkinRows: {count: number}[]): number` — count of
  rows with `count > 0` (or sum of all `count` values — clarify which:
  "total check-ins" likely means number of completion events, i.e. rows
  where a completion happened, not the sum of counts. Default to
  counting rows with `count > 0` unless told otherwise).
- `getCategoryCompletionRate(habits, checkinRows, category, windowDays
  = 30): number` — for habits in `category`, % of target met, averaged
  over the window. Needs a per-day-per-habit "did they hit target"
  check using `getLevelFromCount` or a direct `count >= targetPerDay`
  comparison, averaged across habits and days in the window.
- `getWeeklyCompletionCounts(completedHabitsByDate: Map<string,
  Set<string>>): number[]` — 7 values (Mon–Sun per the screenshot,
  note this starts Monday, unlike `OverallHeatmap`'s Sunday-first
  week — confirm the intended week start before implementing, since it
  changes the day-label order).

### `src/app/dashboard/stats/page.tsx`

- Replace the Phase 1 placeholder.
- Fetch habits + checkins (mirrors the existing pattern in
  `dashboard/page.tsx`).
- 3 stat cards: reuse the existing card shell style (`rounded-2xl
  border ... p-5`, matching `HabitCard`'s container classes).
- Bar chart: `recharts` `BarChart` + `Bar` with `fill="var(--accent)"`
  (or the resolved hex, since `recharts` may not read CSS custom
  properties in all contexts — verify at implementation time), 7 data
  points from `getWeeklyCompletionCounts`.
- 4 completion rings: no existing ring component. Build with SVG
  `<circle>` + `stroke-dasharray`/`stroke-dashoffset` (same
  inline-SVG-only constraint as `GhostMascot`, no chart library needed
  for a single ring), amber arc, dark track, centered percentage text.
  Consider a small `CompletionRing.tsx` component taking `{percentage,
  label}` since it's reused 4 times.
- Full-size `OverallHeatmap`: `weeks={12}` (no `days` prop), same
  `overallEntries` computation already used in Phase 1's Home page —
  now this is the only place computing it at full size.

**Review checklist before merging:** recharts renders correctly in both
light/dark mode, rings' percentages match manual calculation for a
known test habit, bar chart's day order matches intended week start,
`npm run build` + `npm run lint` clean, confirm bundle size impact of
recharts is acceptable (check `next build` output size).

---

## Open questions to resolve before/during implementation

These came up while mapping the screenshots to the existing code and
aren't fully specified yet — flag and confirm rather than guessing
silently during implementation:

1. Does `(app)` route group require physically moving `dashboard/`,
   or can the layout wrap without a file move? Confirm against Next.js
   16's routing behavior before writing the layout.
2. "Add habit" button position: top bar vs. page body (Phase 2).
3. `getBestStreak` and `getTotalCheckins`: per-habit or aggregated
   across all habits? Screenshot shows single numbers, suggesting
   aggregated.
4. Week start for the bar chart: Monday (per screenshot) vs. Sunday
   (per `OverallHeatmap`'s existing convention) — these can legitimately
   differ since they're different components, but confirm it's
   intentional.
5. `GhostMascot` caption text ("Keeping steady...") — new scope beyond
   the original prompt; confirm whether to add it in Phase 1 or skip.
