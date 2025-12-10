import { differenceInMinutes } from 'date-fns'
import type { HabitRoutine, ItemLog, Prediction, SensorEvent } from '../types'

const DECAY_WINDOW_MINUTES = 12 * 60

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))

const decay = (minutesAgo: number) => Math.exp(-minutesAgo / DECAY_WINDOW_MINUTES)

export function scoreVoiceLogs(item: string, logs: ItemLog[]) {
  const normalizedItem = item.trim().toLowerCase()
  const now = new Date()

  return logs.reduce<Record<string, number>>((acc, log) => {
    if (!log.item.toLowerCase().includes(normalizedItem)) return acc
    const minutes = differenceInMinutes(now, new Date(log.timestamp))
    const weight = log.confidence * decay(minutes)
    acc[log.location] = (acc[log.location] || 0) + weight
    return acc
  }, {})
}

export function scoreHabits(item: string, habits: HabitRoutine[]) {
  const normalized = item.toLowerCase()
  const now = new Date()
  const currentHours = now.getHours()
  const currentMinutes = now.getMinutes()
  const currentTimeValue = currentHours * 60 + currentMinutes

  return habits.reduce<Record<string, number>>((acc, habit) => {
    if (!habit.items.some((habitItem) => normalized.includes(habitItem.toLowerCase()))) {
      return acc
    }

    const proximity = habit.times.reduce((best, time) => {
      const [hours, minutes] = time.split(':').map(Number)
      const minuteValue = hours * 60 + minutes
      const delta = Math.abs(minuteValue - currentTimeValue)
      return Math.min(best, delta)
    }, Infinity)

    const weight = clamp(1 - proximity / 180) * (habit.frequency === 'daily' ? 1 : 0.7)
    acc[habit.location] = (acc[habit.location] || 0) + weight
    return acc
  }, {})
}

export function scoreSensorEvents(item: string, events: SensorEvent[]) {
  const normalized = item.toLowerCase()
  const now = new Date()

  return events.reduce<Record<string, number>>((acc, event) => {
    if (!event.item.toLowerCase().includes(normalized)) return acc
    const minutes = differenceInMinutes(now, new Date(event.timestamp))
    const weight = event.confidence * 1.2 * decay(minutes)
    acc[event.location] = (acc[event.location] || 0) + weight
    return acc
  }, {})
}

export function mergeScores(
  ...sources: Array<Record<string, number>>
): Prediction[] {
  const merged = sources.reduce<Record<string, number>>((acc, source) => {
    Object.entries(source).forEach(([location, score]) => {
      acc[location] = (acc[location] || 0) + score
    })
    return acc
  }, {})

  const totalScore = Object.values(merged).reduce((sum, value) => sum + value, 0) || 1

  return Object.entries(merged)
    .map(([location, score]) => ({
      location,
      probability: clamp(score / totalScore),
      reason: '',
    }))
    .sort((a, b) => b.probability - a.probability)
}

export function injectReasons(predictions: Prediction[], reasons: Record<string, string>) {
  return predictions.map((prediction) => ({
    ...prediction,
    reason: reasons[prediction.location] || prediction.reason,
  }))
}
