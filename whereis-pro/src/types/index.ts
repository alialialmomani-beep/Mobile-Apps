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

export interface VoiceLogInput {
  item: string
  location: string
  source?: DataSource
  confidence?: number
  note?: string
}

export interface VoiceCommandResult {
  transcript: string
  confidence: number
}

export interface HabitRoutine {
  id: string
  activity: string
  times: string[]
  location: string
  frequency: 'daily' | 'weekly' | 'custom'
  items: string[]
  lastUpdated: string
}

export interface SensorDetection extends ItemLog {
  pattern: string
  strength: number
}

export interface HeatmapCell {
  id: string
  item?: string
  location: string
  x: number
  y: number
  intensity: number
  type: 'movement' | 'item' | 'probability'
  lastUpdated: string
}

export interface Prediction {
  location: string
  probability: number
  reason: string
  color?: string
}

export interface PredictionResult {
  item: string
  predictions: Prediction[]
  generatedAt: string
}

export interface FeatureToggles {
  voiceLogging: boolean
  habitTracking: boolean
  autoSense: boolean
  indoorMapping: boolean
  heatmaps: boolean
  arNavigation: boolean
  finderNet: boolean
  predictLoss: boolean
}

export interface HeatmapLayerConfig {
  id: string
  label: string
  description: string
}

export interface NavigationInstruction {
  step: string
  distanceMeters: number
  action: string
}

export interface QuickItemShortcut {
  id: string
  label: string
  icon: string
  item: string
}

export interface FinderNetMessage {
  id: string
  author: string
  message: string
  timestamp: string
  resolved?: boolean
}

export interface GeoSample {
  latitude: number
  longitude: number
  accuracy: number
  timestamp: number
}

export interface XRSessionState {
  supported: boolean
  active: boolean
  statusMessage: string
}
