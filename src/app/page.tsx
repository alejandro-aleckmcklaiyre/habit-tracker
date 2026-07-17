import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  Flame,
  CheckCircle,
  ChartLineUp,
  UsersThree,
  BellRinging,
  ArrowRight,
  iconProps,
} from "@/components/icons";

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="flex flex-1 flex-col">
      {/* Nav */}
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
        <div className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          <Flame {...iconProps} weight="fill" className="text-accent" />
          Streakful
        </div>
        <Link
          href="/login"
          className="rounded-full px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-900/5 dark:text-zinc-300 dark:hover:bg-white/5"
        >
          Log in
        </Link>
      </header>

      {/* Hero: asymmetric split, not centered */}
      <section className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-10 px-6 pt-10 pb-20 md:grid-cols-2 md:pt-16">
        <div className="flex flex-col gap-6">
          <h1 className="text-4xl font-semibold leading-none tracking-tight md:text-6xl">
            Build habits
            <br />
            that stick.
          </h1>
          <p className="max-w-[42ch] text-lg leading-relaxed text-zinc-600 dark:text-zinc-400">
            Track daily check-ins, watch your streaks grow, and bring a friend
            along to keep you honest.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-foreground transition-transform active:scale-[0.98]"
            >
              Get started
              <ArrowRight {...iconProps} size={16} />
            </Link>
          </div>
        </div>

        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-zinc-900/10 bg-zinc-100 dark:border-white/10 dark:bg-zinc-900">
          <StreakCard />
        </div>
      </section>

      {/* Features: varied bento, not 3 equal cards */}
      <section className="mx-auto w-full max-w-6xl px-6 py-16">
        <h2 className="max-w-[20ch] text-2xl font-semibold tracking-tight md:text-3xl">
          Everything you need to stay consistent
        </h2>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="flex flex-col gap-3 rounded-2xl bg-accent p-6 text-accent-foreground md:col-span-2">
            <ChartLineUp {...iconProps} size={24} />
            <h3 className="text-lg font-semibold">
              Streaks and completion history
            </h3>
            <p className="max-w-[40ch] text-sm leading-relaxed opacity-90">
              See your current and longest streak per habit, plus a calendar
              heatmap of every check-in.
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-zinc-900/10 bg-white p-6 dark:border-white/10 dark:bg-zinc-950">
            <CheckCircle {...iconProps} size={24} className="text-accent" />
            <h3 className="text-lg font-semibold">Daily check-ins</h3>
            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              Mark a habit done in one tap, with a short backfill window for
              the days you forgot.
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-zinc-900/10 bg-white p-6 dark:border-white/10 dark:bg-zinc-950">
            <UsersThree {...iconProps} size={24} className="text-accent" />
            <h3 className="text-lg font-semibold">Accountability partners</h3>
            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              Invite someone to see your progress and send a nudge when you
              fall behind.
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl bg-zinc-900 p-6 text-zinc-50 md:col-span-2 dark:bg-zinc-800">
            <BellRinging {...iconProps} size={24} />
            <h3 className="text-lg font-semibold">Reminders that respect your day</h3>
            <p className="max-w-[40ch] text-sm leading-relaxed text-zinc-300">
              Opt into a daily nudge at a time you choose, in your own
              timezone. Nothing if you already checked in.
            </p>
          </div>
        </div>
      </section>

      <footer className="mx-auto w-full max-w-6xl px-6 py-8 text-sm text-zinc-500">
        Streakful
      </footer>
    </div>
  );
}

function StreakCard() {
  const days = [1, 1, 1, 0, 1, 1, 1] as const;
  return (
    <div className="absolute inset-0 flex flex-col justify-between p-6">
      <div className="flex items-center gap-2 text-sm font-medium text-zinc-500 dark:text-zinc-400">
        <Flame {...iconProps} weight="fill" className="text-accent" size={16} />
        12 day streak
      </div>
      <div className="grid grid-cols-7 gap-2">
        {days.map((done, i) => (
          <div
            key={i}
            className={
              done
                ? "aspect-square rounded-md bg-accent"
                : "aspect-square rounded-md bg-zinc-900/10 dark:bg-white/10"
            }
          />
        ))}
      </div>
    </div>
  );
}
