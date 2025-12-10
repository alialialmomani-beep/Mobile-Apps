import type { GeoSample } from '@/types'

type PositionHandler = (sample: GeoSample) => void

const geolocationSupported =
  typeof navigator !== 'undefined' && !!navigator.geolocation

export const locationService = {
  isSupported() {
    return geolocationSupported
  },

  async getCurrentPosition(): Promise<GeoSample | null> {
    if (!geolocationSupported) return null
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp,
          })
        },
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 5000 },
      )
    })
  },

  watchPosition(handler: PositionHandler) {
    if (!geolocationSupported) return () => {}
    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        handler({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp,
        })
      },
      (error) => {
        console.warn('Geolocation watch error', error)
      },
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 7_000 },
    )

    return () => navigator.geolocation.clearWatch(watchId)
  },

  estimateRoomFromSignals(signal: { wifi: number; bluetooth: number }) {
    if (signal.wifi > -45) return 'kitchen'
    if (signal.bluetooth > -55) return 'living room'
    if (signal.wifi < -60) return 'balcony'
    return 'bedroom'
  },
}
