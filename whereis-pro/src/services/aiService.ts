import * as tf from '@tensorflow/tfjs'
import type {
  HabitRoutine,
  HeatmapCell,
  ItemLog,
  PredictionResult,
  SensorDetection,
} from '@/types'
import { probabilityCalculator } from '@/utils/probabilityCalculator'

interface PredictionContext {
  item: string
  voiceLogs: ItemLog[]
  habits: HabitRoutine[]
  sensorEvents: SensorDetection[]
  heatmapCells: HeatmapCell[]
}

export const aiService = {
  async predict(context: PredictionContext): Promise<PredictionResult> {
    const now = new Date()
    const rawPredictions = probabilityCalculator.calculate({
      ...context,
      now,
    })

    const tensor = tf.tensor(
      rawPredictions.map((prediction) => prediction.probability || 0.01),
    )
    const normalized = tf.softmax(tensor).arraySync() as number[]
    tensor.dispose()

    const predictions = rawPredictions.map((prediction, index) => ({
      ...prediction,
      probability: Number(normalized[index].toFixed(2)),
      color: ['#ef4444', '#fbbf24', '#10b981'][index] ?? '#0ea5e9',
    }))

    return {
      item: context.item,
      predictions,
      generatedAt: now.toISOString(),
    }
  },

  reinforceLocation(
    location: string,
    cells: HeatmapCell[],
    reward = 0.1,
  ): HeatmapCell[] {
    return cells.map((cell) =>
      cell.location === location
        ? { ...cell, intensity: Math.min(1, cell.intensity + reward) }
        : { ...cell, intensity: Math.max(0.1, cell.intensity * 0.95) },
    )
  },
}
