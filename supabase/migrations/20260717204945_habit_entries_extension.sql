-- Extends habits and checkins to support count-based entries with a
-- derived streak level, per the CRUD + heatmap feature.

alter table public.habits
  add column category text not null default 'other'
    check (category in ('health', 'study', 'work', 'other')),
  add column target_per_day integer not null default 1
    check (target_per_day > 0);

comment on column public.habits.category is 'Habit category: health, study, work, or other.';
comment on column public.habits.target_per_day is 'Target number of completions per day to reach level 4.';

alter table public.checkins
  add column count integer not null default 0
    check (count >= 0);

comment on column public.checkins.count is 'Number of completions recorded for this habit on this date. Level is derived from count and the habit''s target_per_day, computed in the application layer.';
