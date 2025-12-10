import { differenceInMinutes } from 'date-fns'
import type { HabitInsight, HabitRoutine, ItemLog, SensorEvent } from '../types'

export function extractHabitInsights(item: string, habits: HabitRoutine[]): HabitInsight[] {
  const normalized = item.toLowerCase()

  return habits
    .filter((habit) => habit.items.some((habitItem) => normalized.includes(habitItem.toLowerCase())))
    .map((habit) => ({
      location: habit.location,
      confidence: Math.min(1, (habit.streak || 1) / 10 + 0.4),
      supportingHabits: [`${habit.activity} @ ${habit.times.join(', ')}`],
    }))
}

export function buildReasonMap(
  item: string,
  logs: ItemLog[],
  habits: HabitRoutine[],
  sensors: SensorEvent[],
) {
  const reasons: Record<string, string> = {}
  const now = new Date()

  logs.forEach((log) => {
    if (!log.item.toLowerCase().includes(item.toLowerCase())) return
    const minutesAgo = differenceInMinutes(now, new Date(log.timestamp))
    reasons[log.location] = `Voice log ${minutesAgo} min ago`
  })

  const insights = extractHabitInsights(item, habits)
  insights.forEach((insight) => {
    reasons[insight.location] = `${insight.supportingHabits[0]}`
  })

  sensors.forEach((event) => {
    if (!event.item.toLowerCase().includes(item.toLowerCase())) return
    const minutesAgo = differenceInMinutes(now, new Date(event.timestamp))
    reasons[event.location] = `AutoSense ping ${minutesAgo} min ago`
  })

  return reasons
}

export function reinforcePrediction(
  predictions: Record<string, number>,
  confirmedLocation: string,
) {
  const reinforced = { ...predictions }
  reinforced[confirmedLocation] = (reinforced[confirmedLocation] || 0) + 2
  return reinforced
}
