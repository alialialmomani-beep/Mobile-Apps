import type {
  HabitRoutine,
  HeatmapCell,
  ItemLog,
  Prediction,
  SensorDetection,
} from '@/types'

interface ProbabilityInput {
  item: string
  now: Date
  voiceLogs: ItemLog[]
  habits: HabitRoutine[]
  sensorEvents: SensorDetection[]
  heatmapCells: HeatmapCell[]
}

const normalize = (scores: Map<string, number>) => {
  const total = [...scores.values()].reduce((sum, value) => sum + value, 0)
  if (total === 0) return scores
  scores.forEach((value, key) => {
    scores.set(key, Number((value / total).toFixed(2)))
  })
  return scores
}

const withinTimeWindow = (target: string, now: Date, toleranceMinutes = 45) => {
  const [hour, minute] = target.split(':').map(Number)
  const targetDate = new Date(now)
  targetDate.setHours(hour, minute, 0, 0)
  const delta = Math.abs(now.getTime() - targetDate.getTime())
  return delta <= toleranceMinutes * 60 * 1000
}

export const probabilityCalculator = {
  calculate({
    item,
    now,
    voiceLogs,
    habits,
    sensorEvents,
    heatmapCells,
  }: ProbabilityInput) {
    const scores = new Map<string, number>()
    const reasons: Record<string, string[]> = {}

    const addScore = (location: string, amount: number, reason: string) => {
      const nextScore = (scores.get(location) ?? 0) + amount
      scores.set(location, nextScore)
      reasons[location] = [...(reasons[location] ?? []), reason]
    }

    const latestVoice = voiceLogs.find(
      (log) => log.item.toLowerCase() === item.toLowerCase(),
    )
    if (latestVoice) {
      addScore(
        latestVoice.location,
        3 * latestVoice.confidence,
        'Explicit voice log',
      )
    }

    habits
      .filter(
        (habit) =>
          habit.items.map((value) => value.toLowerCase()).includes(item.toLowerCase()),
      )
      .forEach((habit) => {
        const matchingTime = habit.times.some((time) => withinTimeWindow(time, now))
        const weight = matchingTime ? 2 : 1
        addScore(
          habit.location,
          weight,
          matchingTime
            ? `Routine at ${habit.times.join(', ')}`
            : 'Habit preference',
        )
      })

    sensorEvents
      .filter(
        (event) => event.item.toLowerCase() === item.toLowerCase() && event.confidence > 0.5,
      )
      .slice(0, 3)
      .forEach((event) => {
        addScore(event.location, 2.5 * event.confidence, 'AutoSense confirmation')
      })

    heatmapCells
      .filter((cell) => cell.type === 'item' || cell.type === 'probability')
      .forEach((cell) => {
        if (cell.item && cell.item.toLowerCase() !== item.toLowerCase()) return
        const reason =
          cell.type === 'probability'
            ? 'Heatmap likelihood'
            : 'Item placement history'
        addScore(cell.location, cell.intensity, reason)
      })

    if (scores.size === 0) {
      scores.set('unknown', 1)
      reasons['unknown'] = [
        'No signals yet. Try logging the item with your voice.',
      ]
    }

    const normalized = normalize(scores)

    const predictions: Prediction[] = [...normalized.entries()]
      .map(([location, probability]) => ({
        location,
        probability,
        reason: reasons[location]?.join(' · ') ?? 'Insufficient data',
      }))
      .sort((a, b) => b.probability - a.probability)

    return predictions
  },
}
