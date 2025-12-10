import { differenceInMinutes, parseISO } from 'date-fns'
import type { HabitRoutine, ItemLog } from '@/types'

export interface RoutineWindow {
  id: string
  label: string
  items: string[]
  location: string
  times: string[]
}

export const patternRecognition = {
  buildTimeline(habits: HabitRoutine[]): RoutineWindow[] {
    return habits.map((habit) => ({
      id: habit.id,
      label: habit.activity,
      items: habit.items,
      location: habit.location,
      times: habit.times,
    }))
  },

  detectPredictLossTriggers(
    logs: ItemLog[],
    options: { rushingThreshold?: number } = {},
  ) {
    const threshold = options.rushingThreshold ?? 10
    if (logs.length < 2) return null
    const [latest, previous] = logs
    const minutes = differenceInMinutes(
      parseISO(latest.timestamp),
      parseISO(previous.timestamp),
    )
    if (minutes < threshold) {
      return `Unusually quick hand-off detected. Did you remember your ${latest.item}?`
    }
    return null
  },

  summarizeHabitStats(habits: HabitRoutine[]) {
    return habits.reduce<Record<string, number>>((summary, habit) => {
      summary[habit.location] = (summary[habit.location] ?? 0) + habit.items.length
      return summary
    }, {})
  },
}
