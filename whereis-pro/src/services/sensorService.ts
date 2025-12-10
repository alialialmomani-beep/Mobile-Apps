import { v4 as uuid } from 'uuid'
import type { AutoSensePrompt, SensorEvent } from '../types'

export interface MotionSample {
  acceleration: number
  rotation: number
  timestamp: string
}

class SensorService {
  private motionHandler: ((event: DeviceMotionEvent) => void) | null = null
  private gyroHandler: ((event: DeviceOrientationEvent) => void) | null = null
  private mediaStream: MediaStream | null = null

  async requestMotionPermission() {
    const deviceMotion = DeviceMotionEvent as typeof DeviceMotionEvent & {
      requestPermission?: () => Promise<'granted' | 'denied'>
    }

    if (typeof deviceMotion?.requestPermission === 'function') {
      try {
        return await deviceMotion.requestPermission()
      } catch (error) {
        console.warn('Motion permission error', error)
        return 'denied'
      }
    }

    return 'granted'
  }

  async startMotionTracking(onSample: (sample: MotionSample) => void) {
    const permission = await this.requestMotionPermission()
    if (permission !== 'granted') {
      throw new Error('Motion access denied')
    }

    this.motionHandler = (event: DeviceMotionEvent) => {
      const acceleration = event.accelerationIncludingGravity
      const rotation = event.rotationRate

      if (!acceleration || !rotation) return

      const magnitude = Math.sqrt(
        (acceleration.x || 0) ** 2 + (acceleration.y || 0) ** 2 + (acceleration.z || 0) ** 2,
      )
      const rotationMagnitude = Math.sqrt(
        (rotation.alpha || 0) ** 2 + (rotation.beta || 0) ** 2 + (rotation.gamma || 0) ** 2,
      )

      onSample({
        acceleration: Number(magnitude.toFixed(2)),
        rotation: Number(rotationMagnitude.toFixed(2)),
        timestamp: new Date().toISOString(),
      })
    }

    window.addEventListener('devicemotion', this.motionHandler)
  }

  stopMotionTracking() {
    if (this.motionHandler) {
      window.removeEventListener('devicemotion', this.motionHandler)
      this.motionHandler = null
    }

    if (this.gyroHandler) {
      window.removeEventListener('deviceorientation', this.gyroHandler)
      this.gyroHandler = null
    }
  }

  async startAudioFingerprinting(onDetected: (prompt: AutoSensePrompt) => void) {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Audio capture not supported')
    }

    this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioContextClass) {
      throw new Error('Web Audio API not supported')
    }
    const audioContext = new AudioContextClass()
    const source = audioContext.createMediaStreamSource(this.mediaStream)
    const analyser = audioContext.createAnalyser()
    analyser.fftSize = 2048
    source.connect(analyser)

    const bufferLength = analyser.frequencyBinCount
    const dataArray = new Uint8Array(bufferLength)

    const listen = () => {
      analyser.getByteFrequencyData(dataArray)
      const energy = dataArray.reduce((sum, value) => sum + value, 0) / bufferLength

      if (energy > 80) {
        const candidate = this.mapAudioToItem(energy)
        if (candidate) {
          onDetected({
            id: uuid(),
            item: candidate.item,
            location: candidate.location,
            detectedAt: new Date().toISOString(),
            confidence: candidate.confidence,
          })
        }
      }

      if (this.mediaStream) {
        requestAnimationFrame(listen)
      } else {
        source.disconnect()
        analyser.disconnect()
        audioContext.close()
      }
    }

    requestAnimationFrame(listen)
  }

  stopAudioFingerprinting() {
    this.mediaStream?.getTracks().forEach((track) => track.stop())
    this.mediaStream = null
  }

  createSensorEvent(prompt: AutoSensePrompt): SensorEvent {
    return {
      id: prompt.id,
      item: prompt.item,
      location: prompt.location,
      timestamp: prompt.detectedAt,
      confidence: prompt.confidence,
      signal: Number((prompt.confidence * 100).toFixed(1)),
      motionProfile: 'auto-detected',
    }
  }

  private mapAudioToItem(energy: number) {
    if (energy > 150) {
      return { item: 'keys', location: 'kitchen', confidence: 0.8 }
    }
    if (energy > 100) {
      return { item: 'wallet', location: 'entryway', confidence: 0.6 }
    }
    if (energy > 85) {
      return { item: 'lighter', location: 'balcony', confidence: 0.55 }
    }
    return null
  }
}

export const sensorService = new SensorService()
