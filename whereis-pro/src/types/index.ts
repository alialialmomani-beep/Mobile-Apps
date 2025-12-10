export type DataSource = 'voice' | 'habit' | 'autosense' | 'heatmap'

export interface ItemLog {
  id: string
  item: string
  location: string
  timestamp: string
  source: DataSource
  confidence: number
  note?: string
}

export interface HabitRoutine {
  id: string
  activity: string
  times: string[]
  location: string
  frequency: 'daily' | 'weekly' | 'custom'
  items: string[]
  streak?: number
}

export interface SensorEvent {
  id: string
  item: string
  location: string
  timestamp: string
  confidence: number
  signal: number
  motionProfile?: string
}

export interface MovementSample {
  id: string
  location: string
  timestamp: string
  durationMinutes: number
  steps?: number
}

export interface HeatmapPoint {
  id: string
  x: number
  y: number
  value: number
  label: string
  layer: 'movement' | 'items' | 'probability'
  timestamp: string
}

export interface RoomDefinition {
  id: string
  name: string
  width: number
  height: number
  position: [number, number]
  level?: number
}

export interface Prediction {
  location: string
  probability: number
  reason: string
}

export interface PredictionResult {
  item: string
  predictions: Prediction[]
  updatedAt: string
}

export interface AutoSensePrompt {
  id: string
  item: string
  location: string
  detectedAt: string
  confidence: number
}

export interface AppSettings {
  autosenseEnabled: boolean
  notificationsEnabled: boolean
  householdSharing: boolean
  predictiveAlerts: boolean
}

export type TabKey = 'home' | 'logs' | 'habits' | 'heatmap' | 'settings'

export interface XRNavigationInstruction {
  id: string
  text: string
  distanceMeters: number
}

export interface HabitInsight {
  location: string
  confidence: number
  supportingHabits: string[]
}

export interface SpeechRecognitionInstance extends EventTarget {
  lang: string
  continuous: boolean
  interimResults: boolean
  start: () => void
  stop: () => void
  abort: () => void
  onaudiostart: ((event: Event) => void) | null
  onaudioend: ((event: Event) => void) | null
  onresult: ((event: Event) => void) | null
  onerror: ((event: Event) => void) | null
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance

declare global {
  interface Window {
    webkitSpeechRecognition?: SpeechRecognitionConstructor
    SpeechRecognition?: SpeechRecognitionConstructor
  }
}

export {}
