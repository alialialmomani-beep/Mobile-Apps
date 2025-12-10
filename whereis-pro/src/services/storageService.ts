import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type {
  AutoSensePrompt,
  HabitRoutine,
  ItemLog,
  RoomDefinition,
  SensorEvent,
} from '../types'

interface WhereIsProDB extends DBSchema {
  items: {
    key: string
    value: ItemLog
  }
  habits: {
    key: string
    value: HabitRoutine
  }
  sensorEvents: {
    key: string
    value: SensorEvent
  }
  autosensePrompts: {
    key: string
    value: AutoSensePrompt
  }
  rooms: {
    key: string
    value: RoomDefinition
  }
}

class StorageService {
  private dbPromise: Promise<IDBPDatabase<WhereIsProDB>> | null = null

  private async getDB() {
    if (!this.dbPromise) {
      this.dbPromise = openDB<WhereIsProDB>('whereis-pro', 1, {
        upgrade(db) {
          if (!db.objectStoreNames.contains('items')) {
            db.createObjectStore('items', { keyPath: 'id' })
          }
          if (!db.objectStoreNames.contains('habits')) {
            db.createObjectStore('habits', { keyPath: 'id' })
          }
          if (!db.objectStoreNames.contains('sensorEvents')) {
            db.createObjectStore('sensorEvents', { keyPath: 'id' })
          }
          if (!db.objectStoreNames.contains('autosensePrompts')) {
            db.createObjectStore('autosensePrompts', { keyPath: 'id' })
          }
          if (!db.objectStoreNames.contains('rooms')) {
            db.createObjectStore('rooms', { keyPath: 'id' })
          }
        },
      })
    }

    return this.dbPromise
  }

  async getItemLogs() {
    const db = await this.getDB()
    return db.getAll('items')
  }

  async addItemLog(log: ItemLog) {
    const db = await this.getDB()
    await db.put('items', log)
    return log
  }

  async clearItemLogs() {
    const db = await this.getDB()
    await db.clear('items')
  }

  async getHabits() {
    const db = await this.getDB()
    return db.getAll('habits')
  }

  async upsertHabit(habit: HabitRoutine) {
    const db = await this.getDB()
    await db.put('habits', habit)
    return habit
  }

  async deleteHabit(id: string) {
    const db = await this.getDB()
    await db.delete('habits', id)
  }

  async getSensorEvents(limit = 50) {
    const db = await this.getDB()
    const events = await db.getAll('sensorEvents')
    return events.sort((a, b) => Number(new Date(b.timestamp)) - Number(new Date(a.timestamp))).slice(0, limit)
  }

  async addSensorEvent(event: SensorEvent) {
    const db = await this.getDB()
    await db.put('sensorEvents', event)
    return event
  }

  async addAutoSensePrompt(prompt: AutoSensePrompt) {
    const db = await this.getDB()
    await db.put('autosensePrompts', prompt)
    return prompt
  }

  async getAutoSensePrompts() {
    const db = await this.getDB()
    return db.getAll('autosensePrompts')
  }

  async saveRooms(rooms: RoomDefinition[]) {
    const db = await this.getDB()
    const tx = db.transaction('rooms', 'readwrite')
    await tx.store.clear()
    for (const room of rooms) {
      await tx.store.put(room)
    }
    await tx.done
    return rooms
  }

  async getRooms() {
    const db = await this.getDB()
    const rooms = await db.getAll('rooms')
    return rooms.length ? rooms : undefined
  }
}

export const storageService = new StorageService()
