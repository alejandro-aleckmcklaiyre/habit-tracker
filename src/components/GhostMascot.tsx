"use client";

export interface GhostMascotProps {
  /** Average level (0-4) across the last 7 days of OverallHeatmap data. */
  averageLevel: number;
  /** Number of the last 7 days that had level 0 (no habits completed). */
  zeroDaysInWindow: number;
  /**
   * True if at least one habit has been checked in today. Swaps the
   * idle sleepy bob for a livelier "awake" animation and slightly
   * bigger eyes, so the ghost visibly reacts as soon as something's
   * been logged, rather than only over a multi-day average.
   */
  isAwake?: boolean;
}

/**
 * A small floating ghost mascot. Its opacity and glow respond to recent
 * consistency (averageLevel over the last 7 days): dim and glow-less when
 * neglected, bright and glowing when habits are being kept up. Eyes go
 * sad/closed after 3+ zero-completion days in the last week. It also
 * "wakes up" (livelier bob, bigger eyes) on any day something's been
 * logged, independent of the longer-term average.
 */
export function GhostMascot({
  averageLevel,
  zeroDaysInWindow,
  isAwake = false,
}: GhostMascotProps) {
  const clamped = Math.max(0, Math.min(4, averageLevel));
  const opacity = 0.3 + (clamped / 4) * 0.7; // 30% -> 100%
  const glowBlur = 4 + clamped * 6; // 4px -> 28px
  const glowOpacity = 0.15 + (clamped / 4) * 0.45;

  const isSad = zeroDaysInWindow >= 3;
  const eyeRadius = isAwake ? 4.5 : 3.5;

  return (
    <div className="flex items-center justify-center py-6">
      <div
        className={
          isAwake
            ? "ghost-mascot ghost-mascot-awake relative h-24 w-24"
            : "ghost-mascot relative h-24 w-24"
        }
        style={{ opacity }}
      >
        <svg
          viewBox="0 0 96 96"
          width={96}
          height={96}
          role="img"
          aria-label={
            isSad
              ? "Ghost mascot looking sad from missed habits"
              : "Ghost mascot"
          }
        >
          <defs>
            <filter id="ghost-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation={glowBlur / 4} result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Glow layer */}
          <ellipse
            cx={48}
            cy={50}
            rx={30}
            ry={32}
            fill="var(--accent)"
            opacity={glowOpacity}
            filter="url(#ghost-glow)"
          />

          {/* Body */}
          <path
            d="M48 12
               C 28 12, 14 26, 14 48
               L 14 78
               C 14 82, 18 82, 20 79
               L 26 72
               C 28 70, 31 70, 33 72
               L 39 79
               C 41 82, 45 82, 47 79
               L 48 78
               L 49 79
               C 51 82, 55 82, 57 79
               L 63 72
               C 65 70, 68 70, 70 72
               L 76 79
               C 78 82, 82 82, 82 78
               L 82 48
               C 82 26, 68 12, 48 12
               Z"
            fill="var(--accent)"
          />

          {/* Eyes */}
          {isSad ? (
            <>
              <path
                d="M32 44 Q 37 50 42 44"
                stroke="#1c1917"
                strokeWidth={3}
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M54 44 Q 59 50 64 44"
                stroke="#1c1917"
                strokeWidth={3}
                strokeLinecap="round"
                fill="none"
              />
            </>
          ) : (
            <>
              <circle cx={37} cy={46} r={eyeRadius} fill="#1c1917" />
              <circle cx={59} cy={46} r={eyeRadius} fill="#1c1917" />
            </>
          )}
        </svg>
      </div>
    </div>
  );
}
