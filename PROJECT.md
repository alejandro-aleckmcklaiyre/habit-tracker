# Streakful — Habit Accountability Tracker

Internal documentation of what this project is and what has been built so
far. See `prd.md` for the original product spec and `README.md` for
generic Next.js boilerplate instructions.

## What this is

A habit-tracking web app: users create habits, check in daily, and watch
streaks build up in a GitHub-style contribution heatmap. Built with
Next.js (App Router) on the frontend and Supabase (Postgres + Auth) as
the backend — no localStorage, everything is persisted server-side per
signed-in user.

## Stack

- **Framework:** Next.js 16 (App Router, TypeScript, Tailwind CSS v4)
- **Backend:** Supabase (Postgres, Auth, Row-Level Security)
- **Icons:** Phosphor Icons (`@phosphor-icons/react`)
- **Package manager:** npm

## Project structure

```
src/
  app/
    page.tsx                 Landing page (redirects to /dashboard if logged in)
    layout.tsx                Root layout, fonts, metadata
    globals.css                Design tokens (accent color, dark mode), ghost bob animation
    login/
      page.tsx, actions.ts     Email/password login
    signup/
      page.tsx, actions.ts     Email/password signup
    logout/
      route.ts                 POST route, signs out
    auth/callback/
      route.ts                 Exchanges Supabase auth code for a session
                                (used for email confirmation links)
    dashboard/
      page.tsx                  Main app screen: ghost mascot, overall heatmap,
                                 habit list
      actions.ts                 Server actions: createHabit, updateHabit,
                                 deleteHabit, completeHabitToday
  components/
    HabitCard.tsx               Per-habit card: icon, name, category, streak, mark-done
    HabitFormDialog.tsx         Shared add/edit habit modal (name, icon picker,
                                category, target per day)
    ConfirmDialog.tsx            Generic confirm-before-delete modal
    OverallHeatmap.tsx           Aggregated GitHub-style heatmap (all habits combined)
    GhostMascot.tsx              Animated SVG mascot reacting to recent consistency
    icons.tsx                    Central icon re-exports (Phosphor, one stroke weight)
  lib/
    supabase/
      client.ts                 Browser Supabase client
      server.ts                 Server Component / Server Action Supabase client
      middleware.ts              Session refresh logic (used by proxy.ts)
      database.types.ts          Generated TS types from the live Supabase schema
    habits/
      types.ts                   Habit, Entry, HabitCategory, HABIT_ICONS, etc.
      level.ts                    getLevelFromCount, getOverallLevel, LEVEL_COLORS
      streak.ts                   getCurrentStreak
  proxy.ts                       Next.js 16 proxy (formerly middleware.ts) —
                                  refreshes Supabase session, protects /dashboard
supabase/
  migrations/
    20260717200558_initial_schema.sql        profiles, habits, checkins,
                                              partnerships, nudges, notifications
                                              + RLS policies + auto-profile trigger
    20260717204945_habit_entries_extension.sql  Adds habits.category,
                                                 habits.target_per_day,
                                                 checkins.count
```

## Data model (as currently implemented)

Live Supabase tables (see migrations for full DDL):

- **profiles** — one row per user, auto-created via trigger on signup
  (`display_name`, `avatar_url`, `timezone`, `reminder_time`)
- **habits** — `owner_id`, `name`, `icon`, `category`
  (health/study/work/other), `target_per_day`, `is_archived`, etc.
- **checkins** — `habit_id`, `user_id`, `date`, `count` (completions that
  day), unique per `(habit_id, date)`
- **partnerships**, **nudges**, **notifications** — scaffolded per the
  PRD (accountability partners, nudges, in-app notifications) but not
  yet wired into the UI

All tables have Row-Level Security: users only see their own data, plus
read-only access to habits/checkins they're an accepted partner on.

The `level` (0-4) used for heatmap coloring is **derived, not stored** —
computed in the application layer from `count` and `target_per_day`
(`getLevelFromCount`) or, for the aggregated view, from the fraction of
habits completed that day (`getOverallLevel`).

## Auth

Email/password only (Google OAuth was removed — not a current priority).

- `/signup`, `/login` — Server Actions call `supabase.auth.signUp` /
  `signInWithPassword`
- `/logout` — POST route, `supabase.auth.signOut()`
- `/auth/callback` — handles email confirmation link redirects
- `src/proxy.ts` — Next.js 16's replacement for `middleware.ts`. Refreshes
  the session cookie on every request and redirects unauthenticated users
  away from `/dashboard`

## Latest update: dashboard layout refactor

Most recent change reworked the dashboard from "one heatmap per habit
card" to a single aggregated view:

1. **Removed** the per-habit heatmap from `HabitCard` — cards now only
   show icon, name, category, current streak (flame icon + day count),
   and a "Mark done" button.
2. **Added `OverallHeatmap`** — one heatmap for the whole dashboard,
   placed above the habit list. Each cell's level comes from
   `getOverallLevel(completedCount, totalHabits)`:
   - 0 done → level 0
   - <50% of habits → level 1
   - 50–75% → level 2
   - 75–99% → level 3
   - 100% → level 4

   Same 7×12 grid, 12px cells, GitHub color scale, hover tooltip (now
   showing "X of Y habits" instead of a single count), Less→More legend.
3. **Added `GhostMascot`** — a 96×96 inline SVG ghost above the heatmap.
   No image assets. Its opacity (30–100%) and glow strength scale with
   the average heatmap level over the last 7 days; its eyes switch from
   simple dots to a sad/closed expression if 3 or more of the last 7
   days had zero completions. Floats with a slow CSS bob animation
   (`@keyframes ghost-bob` in `globals.css`), respecting
   `prefers-reduced-motion`.
4. Habit CRUD and completion logic (`createHabit`, `updateHabit`,
   `deleteHabit`, `completeHabitToday`) were **not** touched — only the
   dashboard's visual composition changed.

## Design system

- Accent color: amber (`#b45309` light / `#f59e0b` dark), contrast-checked
  against WCAG AA for button text
- One radius system: `rounded-full` (buttons), `rounded-2xl` (cards),
  `rounded-lg` (inputs)
- Icons: Phosphor only, one stroke weight, re-exported from
  `components/icons.tsx`
- Dark mode via `prefers-color-scheme`, tokens defined once in
  `globals.css`

## Known gaps / not yet built

- Accountability partners, nudges, and notifications (tables exist,
  no UI)
- Email reminders (Supabase Edge Function + cron, per PRD section 5.6)
- Calendar heatmap is aggregate-only now; there's no longer a per-habit
  historical view (traded off in the latest refactor above)
- No automated tests yet
