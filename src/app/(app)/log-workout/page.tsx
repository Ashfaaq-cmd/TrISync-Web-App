import Link from "next/link"
import PageHeader from "@/components/page-header"
import PageContentBoundary from "@/components/page-content-boundary"
import {
  DISCIPLINE_CHIP_STYLES,
  DISCIPLINE_LABELS,
  formatDistance,
} from "@/lib/discipline"
import { formatLogDate, formatWorkoutDate } from "@/lib/dates"
import { requireOnboardedUser } from "@/lib/session"
import { getLoggableWorkouts, getRecentLogs } from "@/lib/workout-log"
import DeleteLogButton from "./delete-log-button"
import LogWorkoutForm from "./log-workout-form"
import SavedWorkoutNotice from "./saved-workout-notice"
import { storedInsightSchema } from "@/lib/validations/workout-insight"
import InsightSection from "./insight-section"

export const maxDuration = 120
type PageProps = {
  searchParams: Promise<{ workoutId?: string; saved?: string }>
}

export default function LogWorkoutPage({ searchParams }: PageProps) {
  return (
    <>
      <PageHeader title="Log Workout" subtitle="Record a completed session" />
      <PageContentBoundary>
        <LogWorkoutContent searchParams={searchParams} />
      </PageContentBoundary>
    </>
  )
}

async function LogWorkoutContent({ searchParams }: PageProps) {
  const { user } = await requireOnboardedUser()
  const { workoutId, saved } = await searchParams

  const [workouts, recentLogs] = await Promise.all([
    getLoggableWorkouts(user.id),
    getRecentLogs(user.id),
  ])

  const options = workouts.map((workout) => ({
    id: workout.id,
    discipline: workout.discipline,
    legs:
    workout.discipline === "BRICK"
    ? workout.segments.map((segment)=> segment.discipline)
    : [],
    label: `${formatWorkoutDate(workout.plan.startDate, workout.weekNumber, workout.dayOfWeek)} · ${workout.title}`,
  }))

  // Only pre-select a workout that is really in the user's list
  const initialWorkoutId = options.some((option) => option.id === workoutId)
    ? (workoutId ?? "")
    : ""

  const defaultDate = new Date().toISOString().slice(0, 10)

  return (
    <div className="max-w-2xl space-y-8 p-6 md:p-10 lg:max-w-none">
      {saved && <SavedWorkoutNotice key={saved} />}

      <div className="space-y-8 lg:grid lg:grid-cols-[minmax(0,38fr)_minmax(0,62fr)] lg:items-start lg:gap-8 lg:space-y-0">
        <div className="rounded-xl border border-border bg-surface p-6">
          {/* A new key after saving gives an empty form again */}
          <LogWorkoutForm
            key={saved ?? "new"}
            workouts={options}
            initialWorkoutId={initialWorkoutId}
            defaultDate={defaultDate}
          />
        </div>

        <section>
          <h2 className="mb-3 text-xs font-bold uppercase text-muted">
            Recent sessions
          </h2>
          <p className="mb-3 text-xs text-muted">
            AI feedback sends a session&apos;s duration, distance, pace or speed, heart
            rate and your plan target, plus averages of your recent sessions, to
            Google&apos;s Gemini service. Your notes, name and email are never sent.
          </p>
          {recentLogs.length === 0 ? (
            <p className="text-sm text-muted">No sessions logged yet.</p>
          ) : (
            <ul className="space-y-3 xl:grid xl:grid-cols-2 xl:gap-4 xl:space-y-0">
              {recentLogs.map((log) => {
                const insight = storedInsightSchema.safeParse(log.aiInsight)

                return (
                  <li
                    key={log.id}
                    className="rounded-lg border border-border bg-surface p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs font-bold ${DISCIPLINE_CHIP_STYLES[log.discipline]}`}
                      >
                        {DISCIPLINE_LABELS[log.discipline]}
                      </span>
                      <span className="text-sm text-muted">
                        {formatLogDate(log.date)}
                      </span>
                    </div>
                    <p className="mt-2 font-semibold text-foreground">
                      {log.workout?.title ?? "Unplanned session"}
                    </p>
                    <p className="text-sm text-muted">
                      {[
                        log.durationMin ? `${log.durationMin} min` : null,
                        log.distanceKm
                          ? formatDistance(log.distanceKm, log.discipline)
                          : null,
                        log.avgHeartRate ? `${log.avgHeartRate} bpm` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {log.legs.length > 0 && (
                      <ul className="mt-1 space-y-0.5 text-sm text-muted">
                        {log.legs.map((leg) => (
                          <li key={leg.id}>
                            {DISCIPLINE_LABELS[leg.discipline]} · {leg.durationMin} min
                            {leg.distanceKm
                              ? ` · ${formatDistance(leg.distanceKm, leg.discipline)}`
                              : ""}
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-3 flex items-center gap-4">
                      <Link
                        href={`/log-workout/${log.id}`}
                        className="inline-flex items-center rounded-lg border border-green-700 bg-green-700 px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-green-800 hover:bg-green-800 hover:shadow-md active:translate-y-0 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700 motion-reduce:transform-none motion-reduce:transition-none"
                      >
                        Edit
                      </Link>
                      <DeleteLogButton logId={log.id} />
                    </div>
                    <InsightSection
                      logId={log.id}
                      insight={insight.success ? insight.data : null}
                    />
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}