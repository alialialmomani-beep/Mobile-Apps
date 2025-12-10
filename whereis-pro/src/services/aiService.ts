import { v4 as uuid } from 'uuid'
import type {
  HabitRoutine,
  ItemLog,
  PredictionResult,
  RoomDefinition,
  SensorEvent,
} from '../types'
import {
  injectReasons,
  mergeScores,
  scoreHabits,
  scoreSensorEvents,
  scoreVoiceLogs,
} from '../utils/probabilityCalculator'
import { buildReasonMap, reinforcePrediction } from '../utils/patternRecognition'
import { storageService } from './storageService'

class AIService {
  private reinforcementMemory: Record<string, Record<string, number>> = {}

  async predictItemLocation(
    itemQuery: string,
    logs: ItemLog[],
    habits: HabitRoutine[],
    sensors: SensorEvent[],
    rooms: RoomDefinition[],
  ): Promise<PredictionResult> {
    const normalizedItem = itemQuery.trim().toLowerCase()

    const voiceScores = scoreVoiceLogs(normalizedItem, logs)
    const habitScores = scoreHabits(normalizedItem, habits)
    const sensorScores = scoreSensorEvents(normalizedItem, sensors)
    const reinforcementScores = this.reinforcementMemory[normalizedItem] || {}

    let predictions = mergeScores(voiceScores, habitScores, sensorScores, reinforcementScores)

    if (!predictions.length && rooms.length) {
      const fallbackProbability = 1 / rooms.length
      predictions = rooms.map((room) => ({
        location: room.name,
        probability: fallbackProbability,
        reason: 'Exploratory suggestion based on default map',
      }))
    }

    const reasons = buildReasonMap(normalizedItem, logs, habits, sensors)
    const enriched = injectReasons(predictions, reasons).map((prediction) => ({
      ...prediction,
      probability: Number(prediction.probability.toFixed(2)),
      reason: prediction.reason || 'Weighted from stored patterns',
    }))

    return {
      item: normalizedItem,
      predictions: enriched.slice(0, 3),
      updatedAt: new Date().toISOString(),
    }
  }

  async confirmPrediction(item: string, location: string) {
    const normalizedItem = item.toLowerCase()
    const existingScores = this.reinforcementMemory[normalizedItem] || {}
    this.reinforcementMemory[normalizedItem] = reinforcePrediction(existingScores, location)

    await storageService.addItemLog({
      id: uuid(),
      item: normalizedItem,
      location,
      timestamp: new Date().toISOString(),
      source: 'autosense',
      confidence: 1,
    })
  }
}

export const aiService = new AIService()
