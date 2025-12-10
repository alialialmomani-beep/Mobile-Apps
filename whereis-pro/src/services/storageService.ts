import {
  openDB,
  type DBSchema,
  type IDBPDatabase,
  type StoreNames,
} from 'idb'
import type {
  HabitRoutine,
  HeatmapCell,
  ItemLog,
  SensorDetection,
} from '@/types'

interface WhereIsProDB extends DBSchema {
  voiceLogs: {
    key: string
    value: ItemLog
    indexes: { 'by-item': string; 'by-location': string }
  }
  habits: {
    key: string
    value: HabitRoutine
    indexes: { 'by-location': string }
  }
  sensors: {
    key: string
    value: SensorDetection
    indexes: { 'by-pattern': string }
  }
  heatmap: {
    key: string
    value: HeatmapCell
    indexes: { 'by-location': string; 'by-type': string }
  }
}

const DB_NAME = 'whereis-pro'
const DB_VERSION = 1

let dbPromise: Promise<IDBPDatabase<WhereIsProDB>> | null = null

const getDB = () => {
  if (!dbPromise) {
    dbPromise = openDB<WhereIsProDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('voiceLogs')) {
          const store = db.createObjectStore('voiceLogs', { keyPath: 'id' })
          store.createIndex('by-item', 'item', { unique: false })
          store.createIndex('by-location', 'location', { unique: false })
        }

        if (!db.objectStoreNames.contains('habits')) {
          const store = db.createObjectStore('habits', { keyPath: 'id' })
          store.createIndex('by-location', 'location', { unique: false })
        }

        if (!db.objectStoreNames.contains('sensors')) {
          const store = db.createObjectStore('sensors', { keyPath: 'id' })
          store.createIndex('by-pattern', 'pattern', { unique: false })
        }

        if (!db.objectStoreNames.contains('heatmap')) {
          const store = db.createObjectStore('heatmap', { keyPath: 'id' })
          store.createIndex('by-location', 'location', { unique: false })
          store.createIndex('by-type', 'type', { unique: false })
        }
      },
    })
  }

  return dbPromise
}

const sortByTimestamp = <T extends ItemLog | SensorDetection>(entries: T[]) =>
  entries.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  )

export const storageService = {
  async seedHeatmap(defaultCells: HeatmapCell[]) {
    const db = await getDB()
    const tx = db.transaction('heatmap', 'readwrite')
    await Promise.all(defaultCells.map((cell) => tx.store.put(cell)))
    await tx.done
  },

  async saveVoiceLog(entry: ItemLog) {
    const db = await getDB()
    await db.put('voiceLogs', entry)
    return entry
  },

  async getVoiceLogs() {
    const db = await getDB()
    const entries = await db.getAll('voiceLogs')
    return sortByTimestamp(entries)
  },

  async searchVoiceLogs(term: string) {
    const logs = await this.getVoiceLogs()
    if (!term) return logs
    const lowered = term.toLowerCase()
    return logs.filter(
      (log) =>
        log.item.toLowerCase().includes(lowered) ||
        log.location.toLowerCase().includes(lowered),
    )
  },

  async saveHabit(habit: HabitRoutine) {
    const db = await getDB()
    await db.put('habits', habit)
    return habit
  },

  async getHabits() {
    const db = await getDB()
    return db.getAll('habits')
  },

  async saveSensorDetection(detection: SensorDetection) {
    const db = await getDB()
    await db.put('sensors', detection)
    return detection
  },

  async getSensorDetections(limit = 25) {
    const db = await getDB()
    const entries = await db.getAll('sensors')
    return sortByTimestamp(entries).slice(0, limit)
  },

  async putHeatmapCells(cells: HeatmapCell[]) {
    const db = await getDB()
    const tx = db.transaction('heatmap', 'readwrite')
    await Promise.all(cells.map((cell) => tx.store.put(cell)))
    await tx.done
  },

  async getHeatmapCells(type?: HeatmapCell['type']) {
    const db = await getDB()
    if (!type) return db.getAll('heatmap')
    const tx = db.transaction('heatmap', 'readonly')
    return tx.store.index('by-type').getAll(type)
  },

  async clearAll() {
    const db = await getDB()
    await Promise.all(
      ['voiceLogs', 'habits', 'sensors', 'heatmap'].map((storeName) =>
        db.clear(storeName as StoreNames<WhereIsProDB>),
      ),
    )
  },
}
