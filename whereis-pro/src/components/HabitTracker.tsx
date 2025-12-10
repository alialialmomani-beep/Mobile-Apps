import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { HabitRoutine } from '@/types'
import { patternRecognition } from '@/utils/patternRecognition'

interface HabitTrackerProps {
  habits: HabitRoutine[]
  onCreateHabit: (
    payload: Omit<HabitRoutine, 'id' | 'lastUpdated'>,
  ) => Promise<void>
}

const defaultTimes = ['10:00', '14:00', '18:00']

export const HabitTracker = ({ habits, onCreateHabit }: HabitTrackerProps) => {
  const [form, setForm] = useState({
    activity: 'smoke',
    location: 'balcony',
    frequency: 'daily',
    times: defaultTimes,
    items: 'cigarettes,lighter',
  })
  const [saving, setSaving] = useState(false)

  const timeline = useMemo(
    () => patternRecognition.buildTimeline(habits),
    [habits],
  )

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    try {
      await onCreateHabit({
        activity: form.activity,
        location: form.location,
        frequency: form.frequency as HabitRoutine['frequency'],
        times: form.times,
        items: form.items.split(',').map((value) => value.trim()),
      })
      setSaving(false)
    } catch (error) {
      console.error(error)
      setSaving(false)
    }
  }

  return (
    <section className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-white/10 bg-slate-900/60 p-4 sm:p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">Habit routines</h2>
          <span className="text-xs uppercase tracking-wide text-secondary">
            {habits.length} routines
          </span>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="text-sm text-slate-200">
            Activity
            <input
              value={form.activity}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, activity: event.target.value }))
              }
              className="mt-1 w-full rounded-2xl border border-white/10 bg-slate-800/60 px-3 py-2 text-white"
            />
          </label>
          <label className="text-sm text-slate-200">
            Location
            <input
              value={form.location}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, location: event.target.value }))
              }
              className="mt-1 w-full rounded-2xl border border-white/10 bg-slate-800/60 px-3 py-2 text-white"
            />
          </label>
          <label className="text-sm text-slate-200">
            Times (comma separated)
            <input
              value={form.times.join(', ')}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  times: event.target.value.split(',').map((value) => value.trim()),
                }))
              }
              className="mt-1 w-full rounded-2xl border border-white/10 bg-slate-800/60 px-3 py-2 text-white"
            />
          </label>
          <label className="text-sm text-slate-200">
            Items
            <input
              value={form.items}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, items: event.target.value }))
              }
              className="mt-1 w-full rounded-2xl border border-white/10 bg-slate-800/60 px-3 py-2 text-white"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="mt-4 w-full rounded-2xl bg-secondary py-2 font-semibold text-white"
        >
          {saving ? 'Saving...' : 'Save routine'}
        </button>
      </form>

      <div className="rounded-3xl bg-slate-900/70 p-4">
        <h3 className="text-lg font-semibold text-white">Routine timeline</h3>
        <div className="mt-4 space-y-3">
          {timeline.map((window) => (
            <div
              key={window.id}
              className="rounded-2xl border border-white/5 bg-slate-800/50 px-4 py-3 text-sm text-white"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-primary/30 px-2 py-0.5 text-xs">
                  {window.location}
                </span>
                <span className="font-semibold">{window.label}</span>
              </div>
              <p className="mt-1 text-secondary">{window.items.join(', ')}</p>
              <p className="text-xs text-slate-400">{window.times.join(' • ')}</p>
            </div>
          ))}
          {!timeline.length && (
            <p className="rounded-2xl bg-slate-800/40 px-4 py-4 text-center text-sm text-slate-400">
              Define routines to unlock predictive suggestions.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
