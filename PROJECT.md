# Streakful — Habit Accountability Tracker

Internal documentation of what this project is and what has been built so
far. See `prd.md` for the original product spec and `README.md` for
generic Next.js boilerplate instructions.

## What this is

A habit-tracking web app: users create habits, check in daily, and watch
consistency build up in a GitHub-style contribution heatmap, with a
mascot that reacts to how consistent they've been. Built with Next.js
(App Router) on the frontend and Supabase (Postgres + Auth) as the
backend — no localStorage, everything is persisted server-side per
signed-in user. Deployed on Vercel.

## Stack

- **Framework:** Next.js 16 (App Router, TypeScript, Tailwind CSS v4)
- **Backend:** Supabase (Postgres, Auth, Row-Level Security)
- **Icons:** Phosphor Icons (`@phosphor-icons/react`)
- **Hosting:** Vercel
- **Package manager:** npm

## Project structure

```
src/
  app/
    page.tsx                    Landing page (redirects to /dashboard if logged in)
    layout.tsx                  Root layout, fonts, metadata
    globals.css                 Design tokens (accent color, dark mode), ghost bob animation
    login/
      page.tsx, actions.ts       Email/password login, "Forgot your password?" link
    signup/
      page.tsx, actions.ts       Email/password signup
    forgot-password/
      page.tsx, actions.ts       Request a password reset email
    reset-password/
      page.tsx, actions.ts       Set a new password (reached via emailed link)
    logout/
      route.ts                   POST route, signs out
    auth/callback/
      route.ts                   Exchanges Supabase auth code for a session
                                  (used for email confirmation AND password
                                  reset links; supports a `next` redirect param)
    dashboard/
      page.tsx                    Main app screen: ghost mascot, overall heatmap,
                                   habit list
      actions.ts                   Server actions: createHabit, updateHabit,
                                   deleteHabit, completeHabitToday
  components/
    HabitCard.tsx                 Per-habit card: icon, name, category, streak, mark-done
    HabitFormDialog.tsx           Shared add/edit habit modal (name, icon picker,
                                  category, target per day)
    ConfirmDialog.tsx              Generic confirm-before-delete modal
    OverallHeatmap.tsx             Aggregated GitHub-style heatmap (all habits combined)
    GhostMascot.tsx                Animated SVG mascot reacting to recent consistency
    icons.tsx                      Central icon re-exports (Phosphor, one stroke weight)
  lib/
    supabase/
      client.ts                   Browser Supabase client
      server.ts                   Server Component / Server Action Supabase client
      middleware.ts                Session refresh + route protection logic
                                   (used by proxy.ts)
      database.types.ts            Generated TS types from the live Supabase schema
    habits/
      types.ts                     Habit, Entry, HabitCategory, HABIT_ICONS, etc.
      level.ts                      getLevelFromCount, getOverallLevel, LEVEL_COLORS
      streak.ts                     getCurrentStreak
  proxy.ts                         Next.js 16 proxy (formerly middleware.ts) —
                                    refreshes Supabase session, protects
                                    /dashboard and /reset-password
supabase/
  migrations/
    20260717200558_initial_schema.sql            profiles, habits, checkins,
                                                  partnerships, nudges, notifications
                                                  + RLS policies + auto-profile trigger
    20260717204945_habit_entries_extension.sql   Adds habits.category,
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

Email/password only (Google OAuth was intentionally removed early on —
not a current priority).

- `/signup` — `supabase.auth.signUp()`, triggers a confirmation email
- `/login` — `supabase.auth.signInWithPassword()`, has a "Forgot your
  password?" link
- `/forgot-password` — `supabase.auth.resetPasswordForEmail()`. Shows
  the same success message whether or not the email is registered, to
  avoid account enumeration
- `/reset-password` — `supabase.auth.updateUser({ password })`, requires
  an active (recovery) session; signs that session out and redirects to
  `/login` with a success message on completion
- `/logout` — POST route, `supabase.auth.signOut()`
- `/auth/callback` — shared route handler that exchanges a Supabase auth
  `code` for a session via `exchangeCodeForSession`. Used by **both**
  email confirmation links and password-reset links; accepts a `next`
  query param to control the post-exchange redirect (defaults to
  `/dashboard`, password reset passes `next=/reset-password`)
- `src/proxy.ts` (+ `src/lib/supabase/middleware.ts`) — Next.js 16's
  replacement for `middleware.ts`. Refreshes the session cookie on every
  request and redirects unauthenticated users away from `/dashboard` and
  `/reset-password`

### Origin handling for email redirect links

Both `signup/actions.ts` and `forgot-password/actions.ts` build the
`emailRedirectTo` / `redirectTo` URL from the request's `Host` header
(with `NEXT_PUBLIC_SITE_URL` taking priority if set), **not** the
`Origin` header. Origin is unreliable on same-origin Server Action
requests behind Vercel's edge network and was previously producing a
literal `"null/auth/callback"` redirect URL — this was a confirmed bug,
now fixed in both actions.

### Known environment-specific config (Supabase dashboard, not code)

These live outside the codebase and have caused real incidents (see
"Recent fixes" below) — check them if any auth email link misbehaves:

- **Authentication → URL Configuration → Site URL** must be the
  production Vercel URL, not `localhost`. Supabase falls back to this
  value whenever a requested redirect isn't on the allow-list below.
- **Authentication → URL Configuration → Redirect URLs** must include
  `https://<your-vercel-domain>/auth/callback` (add a wildcard like
  `https://*.vercel.app/auth/callback` if preview deployments should
  work too).
- **Vercel → Environment Variables** must have
  `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  set for Production (and Preview, if used) — `.env.local` is never
  deployed.
- Optional: setting `NEXT_PUBLIC_SITE_URL` in Vercel's env vars makes
  the redirect origin fully deterministic regardless of headers.

## Recent fixes (auth flow)

- **`emailRedirectTo` built from `Origin` header** → produced
  `"null/auth/callback"` on Vercel. Fixed by deriving origin from `Host`
  header instead, in both `signup/actions.ts` and
  `forgot-password/actions.ts`.
- **Missing `return` before `redirect()` calls** in `login/actions.ts`
  and `signup/actions.ts` early-exit branches — latent correctness bug,
  closed while fixing the above.
- **Password reset email linked to `localhost`** — root cause was the
  Supabase dashboard's Site URL still being set to `localhost:3000`
  from local development; Supabase silently falls back to Site URL when
  the requested `redirectTo` isn't on the Redirect URLs allow-list.
  This is a dashboard config issue, not a code issue — see the
  environment-specific config section above.
- A stray `git add .` was accidentally pasted at the top of
  `forgot-password/actions.ts` above the `"use server"` directive,
  which would have broken compilation. Removed.

## Dashboard layout (current)

The dashboard was refactored from "one heatmap per habit card" to a
single aggregated view:

1. `HabitCard` shows only icon, name, category, current streak (flame
   icon + day count), and a "Mark done" button — no per-habit heatmap.
2. `OverallHeatmap` — one heatmap for the whole dashboard, placed above
   the habit list. Each cell's level comes from
   `getOverallLevel(completedCount, totalHabits)`:
   - 0 done → level 0
   - <50% of habits → level 1
   - 50–75% → level 2
   - 75–99% → level 3
   - 100% → level 4

   7×12 grid, 12px cells, GitHub color scale, hover tooltip showing
   "X of Y habits", Less→More legend.
3. `GhostMascot` — a 96×96 inline SVG ghost above the heatmap, no image
   assets. Opacity (30–100%) and glow strength scale with the average
   heatmap level over the last 7 days; eyes switch from dots to a
   sad/closed expression if 3+ of the last 7 days had zero completions.
   Floats with a slow CSS bob animation (`@keyframes ghost-bob` in
   `globals.css`), respecting `prefers-reduced-motion`.
4. Habit CRUD and completion logic (`createHabit`, `updateHabit`,
   `deleteHabit`, `completeHabitToday`) are unchanged by any of the
   above — only the dashboard's visual composition changed.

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
- Calendar heatmap is aggregate-only now; there's no per-habit
  historical view (traded off in the dashboard refactor above)
- No automated tests yet
- No rate limiting on `/forgot-password` — relies solely on Supabase's
  built-in email-sending throttling
