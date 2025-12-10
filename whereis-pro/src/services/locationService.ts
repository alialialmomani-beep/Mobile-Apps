import type { MovementSample, RoomDefinition } from '../types'

export interface GeoPoint {
  latitude: number
  longitude: number
  accuracy?: number
}

export interface LocationSnapshot {
  point?: GeoPoint
  room?: string
  wifiSignal?: number
  bluetoothSignal?: number
  stepsInSession: number
  timestamp: string
}

class LocationService {
  private watchId: number | null = null
  private steps = 0

  async getCurrentPosition(): Promise<GeoPoint | undefined> {
    if (!navigator.geolocation) return undefined

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
          })
        },
        () => resolve(undefined),
        { enableHighAccuracy: true, maximumAge: 10_000 },
      )
    })
  }

  trackPosition(onUpdate: (snapshot: LocationSnapshot) => void) {
    if (!navigator.geolocation) {
      throw new Error('Geolocation is not supported')
    }

    this.steps = 0

    this.watchId = navigator.geolocation.watchPosition(
      (position) => {
        this.steps += 6 // approximate steps between GPS updates
        onUpdate({
          point: {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
          },
          room: this.estimateRoomFromSignals(),
          wifiSignal: this.randomSignal(),
          bluetoothSignal: this.randomSignal(),
          stepsInSession: this.steps,
          timestamp: new Date().toISOString(),
        })
      },
      (error) => {
        console.warn('Geolocation error', error)
      },
      { enableHighAccuracy: true, maximumAge: 5000 },
    )

    return () => this.stopTracking()
  }

  stopTracking() {
    if (this.watchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(this.watchId)
    }
    this.watchId = null
  }

  inferMovementHeatmap(samples: MovementSample[]): Record<string, number> {
    return samples.reduce<Record<string, number>>((acc, sample) => {
      acc[sample.location] = (acc[sample.location] || 0) + sample.durationMinutes
      return acc
    }, {})
  }

  suggestRoomFromHabits(item: string, rooms: RoomDefinition[]) {
    const normalized = item.toLowerCase()
    if (normalized.includes('keys')) return rooms.find((room) => room.id === 'entryway')
    if (normalized.includes('wallet')) return rooms.find((room) => room.id === 'living-room')
    if (normalized.includes('cigarette')) return rooms.find((room) => room.id === 'balcony')
    return rooms[0]
  }

  private estimateRoomFromSignals() {
    const signals = ['kitchen', 'living room', 'bedroom', 'balcony']
    return signals[Math.floor(Math.random() * signals.length)]
  }

  private randomSignal() {
    return 40 + Math.random() * 60
  }
}

export const locationService = new LocationService()
