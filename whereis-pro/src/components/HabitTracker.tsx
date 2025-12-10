import { type FormEvent, useMemo, useState } from 'react'
import { v4 as uuid } from 'uuid'
import type { HabitRoutine, HabitInsight } from '../types'
import { extractHabitInsights } from '../utils/patternRecognition'

interface HabitTrackerProps {
  habits: HabitRoutine[]
  onSave: (habit: HabitRoutine) => void
  onDelete: (id: string) => void
  trackedItem?: string
}

const frequencies: HabitRoutine['frequency'][] = ['daily', 'weekly', 'custom']

export function HabitTracker({ habits, onSave, onDelete, trackedItem }: HabitTrackerProps) {
  const [activity, setActivity] = useState('')
  const [location, setLocation] = useState('')
  const [time, setTime] = useState('08:00')
  const [items, setItems] = useState('')
  const [frequency, setFrequency] = useState<HabitRoutine['frequency']>('daily')

  const insights: HabitInsight[] = useMemo(() => {
    if (!trackedItem) return []
    return extractHabitInsights(trackedItem, habits)
  }, [habits, trackedItem])

  const groupedHabits = useMemo(() => {
    return habits.reduce<Record<string, HabitRoutine[]>>((acc, habit) => {
      acc[habit.location] = acc[habit.location] || []
      acc[habit.location].push(habit)
      return acc
    }, {})
  }, [habits])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!activity || !location) return

    onSave({
      id: uuid(),
      activity,
      location,
      times: [time],
      items: items.split(',').map((item) => item.trim()).filter(Boolean),
      frequency,
      streak: 1,
    })

    setActivity('')
    setLocation('')
    setItems('')
    setTime('08:00')
    setFrequency('daily')
  }

  return (
    <section className="glass-panel p-6 space-y-6">
      <header>
        <p className="text-xs uppercase text-white/50">Habit intelligence</p>
        <h2 className="text-2xl font-semibold">Routines & patterns</h2>
      </header>

      <form onSubmit={handleSubmit} className="grid gap-3 md:grid-cols-2">
        <label className="text-sm text-white/70">
          Activity
          <input
            value={activity}
            onChange={(event) => setActivity(event.target.value)}
            className="mt-1 w-full rounded-2xl bg-white/5 border border-white/10"
            placeholder="Smoke"
            required
          />
        </label>
        <label className="text-sm text-white/70">
          Location
          <input
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            className="mt-1 w-full rounded-2xl bg-white/5 border border-white/10"
            placeholder="Balcony"
            required
          />
        </label>
        <label className="text-sm text-white/70">
          Time
          <input
            type="time"
            value={time}
            onChange={(event) => setTime(event.target.value)}
            className="mt-1 w-full rounded-2xl bg-white/5 border border-white/10"
            required
          />
        </label>
        <label className="text-sm text-white/70">
          Items involved
          <input
            value={items}
            onChange={(event) => setItems(event.target.value)}
            className="mt-1 w-full rounded-2xl bg-white/5 border border-white/10"
            placeholder="cigarettes, lighter"
          />
        </label>
        <div>
          <p className="text-sm text-white/70">Frequency</p>
          <div className="mt-2 flex gap-2">
            {frequencies.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setFrequency(option)}
                className={`flex-1 rounded-2xl border px-3 py-2 capitalize ${
                  frequency === option ? 'border-accent text-accent' : 'border-white/10 text-white/70'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <button
          type="submit"
          className="md:col-span-2 rounded-2xl bg-secondary py-3 font-semibold"
        >
          Save Routine
        </button>
      </form>

      <div>
        <h3 className="text-lg font-semibold">Routine timeline</h3>
        <div className="mt-4 space-y-4">
          {Object.entries(groupedHabits).map(([locationKey, group]) => (
            <div key={locationKey} className="rounded-2xl bg-white/5 p-4">
              <div className="flex items-center justify-between">
                <p className="font-semibold capitalize">{locationKey}</p>
                <span className="text-xs text-white/50">{group.length} routines</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-3">
                {group.map((habit) => (
                  <div key={habit.id} className="rounded-2xl bg-surface/70 px-4 py-2">
                    <p className="text-sm font-semibold">{habit.activity}</p>
                    <p className="text-xs text-white/50">{habit.times.join(', ')}</p>
                    <button
                      type="button"
                      onClick={() => onDelete(habit.id)}
                      className="mt-2 text-xs text-error"
                    >
                      remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {!habits.length && <p className="text-sm text-white/60">No routines yet.</p>}
        </div>
      </div>

      {!!insights.length && (
        <div>
          <h3 className="text-lg font-semibold">Pattern statistics</h3>
          <ul className="mt-3 space-y-2">
            {insights.map((insight) => (
              <li key={insight.location} className="rounded-2xl bg-white/5 p-3">
                <p className="font-semibold capitalize">{insight.location}</p>
                <p className="text-xs text-white/60">
                  {Math.round(insight.confidence * 100)}% confidence - {insight.supportingHabits.join(', ')}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
