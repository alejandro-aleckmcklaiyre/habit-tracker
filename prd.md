# Habit Accountability Tracker — PRD

## 1. Overview
A web app that helps users build and stick to habits by tracking daily check-ins, streaks, and progress over time. Users can optionally add accountability partners who can see their progress and nudge them.

**Tech stack:** Next.js (App Router), Supabase (Postgres, Auth, Row-Level Security, Realtime).

## 2. Goals
- Let users create and track daily/weekly habits.
- Visualize consistency via streaks and completion history.
- Enable lightweight social accountability (partners/groups can view progress and send encouragement).
- Send reminders so users don't forget to check in.

## 3. Non-Goals
- Not building a full social network (no feeds, likes, comments beyond simple nudges/reactions).
- Not building native mobile apps in v1 (responsive web only).
- Not handling complex habit types like quantitative goals with units (e.g. "run 5km") in v1 — binary/done-or-not habits only.

## 4. Target Users
- Individuals trying to build personal habits (exercise, reading, meditation, etc.)
- Small groups (friends, coworkers) who want mutual accountability.

## 5. Core Features (v1)

### 5.1 Authentication
- Email/password and OAuth (Google) sign-in via Supabase Auth.
- Each user has a profile (display name, avatar, timezone).

### 5.2 Habit Management
- Create a habit with: name, description, frequency (daily, specific weekdays, X times per week), color/icon, start date.
- Edit or archive (soft-delete) a habit.
- View list of active habits on a dashboard.

### 5.3 Daily Check-ins
- Mark a habit as "done" for the current day (or a past day, within a reasonable backfill window, e.g. 3 days).
- Undo a check-in.
- Check-ins are timestamped and stored per user per habit per date.

### 5.4 Streaks & Stats
- Current streak and longest streak per habit, computed from check-in history.
- Completion rate (last 7/30/90 days) per habit.
- Calendar heatmap view per habit (like GitHub contributions graph).

### 5.5 Accountability Partners
- Invite another registered user (by email) to be an accountability partner on a specific habit.
- Partners can view the habit's streak/completion data (read-only) but not edit it.
- Partners can send a "nudge" (simple predefined encouragement/reminder message) — max one nudge per day per habit to avoid spam.
- Users can revoke a partner's access at any time.

### 5.6 Reminders
- Users can opt into daily email reminders (via Supabase Edge Function + cron) sent at a user-configured time in their timezone, only if they haven't checked in yet that day.

### 5.7 Notifications
- In-app notification list for: nudges received, partner invites, milestone achievements (e.g. 7-day, 30-day, 100-day streaks).

## 6. Data Model (initial sketch)

- `profiles` — id (uid), display_name, avatar_url, timezone, reminder_time, created_at
- `habits` — id, owner_id, name, description, frequency (jsonb: type + config), color, icon, start_date, is_archived, created_at
- `checkins` — id, habit_id, user_id, date, completed_at, note (nullable)
- `partnerships` — id, habit_id, owner_id, partner_id, status (pending/accepted/revoked), created_at
- `nudges` — id, partnership_id, sender_id, message, created_at
- `notifications` — id, user_id, type, payload (jsonb), read_at, created_at

All tables use Row-Level Security: users can only read/write their own habits and checkins; partners get read-only access to habits/checkins they're linked to via an accepted partnership.

## 7. Key User Flows

1. **Onboarding:** Sign up → set timezone → create first habit → guided to do first check-in.
2. **Daily use:** Open dashboard → see today's habits → tap to mark done → see streak update.
3. **Invite partner:** Open a habit → "Add accountability partner" → enter email → partner accepts invite → partner sees read-only view.
4. **Nudge:** Partner opens shared habit → sees not-yet-checked-in today → sends nudge → owner gets in-app + email notification.

## 8. Success Metrics
- % of users with at least 1 active habit after 7 days.
- 7-day and 30-day retention (user opens app and checks in).
- Average streak length across active habits.
- % of habits with at least one accountability partner.

## 9. Technical Notes
- **Frontend:** Next.js App Router, Server Components for data fetching, Server Actions for mutations where practical, Tailwind for styling.
- **Backend:** Supabase Postgres with RLS policies enforcing per-user and partner access; Supabase Auth for sessions; Supabase Edge Functions + `pg_cron` (or external scheduler) for reminder emails.
- **Realtime:** Supabase Realtime subscriptions to update partner views live when a check-in happens (optional, nice-to-have for v1).
- **Streak calculation:** Computed on read (via SQL function/view) rather than stored denormalized, to avoid drift; can be cached client-side per session.

## 10. Open Questions
- Should partnerships be per-habit or account-wide (partner sees all of a user's habits)?
- What's the backfill window for late check-ins — 3 days, 7 days, or unlimited?
- Do we need push notifications (web push) in v1, or is email sufficient?
- Should missed days break a streak immediately, or is there a "grace day" per week?

## 11. Out of Scope for v1
- Habit templates/marketplace.
- Group challenges with leaderboards.
- Quantitative/measurable habits (counts, durations, units).
- Native mobile apps.
