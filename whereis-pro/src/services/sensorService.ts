type MotionHandler = (payload: { acceleration: number; rotation: number }) => void
type AudioHandler = (payload: { intensity: number }) => void
type PromptHandler = (message: string) => void

const hasWindow = typeof window !== 'undefined'

const average = (...values: number[]) =>
  values.reduce((sum, value) => sum + Math.abs(value || 0), 0) / values.length

export const sensorService = {
  async ensureMotionPermission() {
    if (!hasWindow || typeof DeviceMotionEvent === 'undefined') return true
    const deviceMotion = DeviceMotionEvent as typeof DeviceMotionEvent & {
      requestPermission?: () => Promise<'granted' | 'denied'>
    }
    if (typeof deviceMotion.requestPermission === 'function') {
      try {
        const result = await deviceMotion.requestPermission()
        return result === 'granted'
      } catch {
        return false
      }
    }
    return true
  },

  startMotionMonitor(handler: MotionHandler) {
    if (!hasWindow || typeof window.addEventListener === 'undefined') return () => {}

    const listener = (event: DeviceMotionEvent) => {
      const acceleration = average(
        event.accelerationIncludingGravity?.x ?? 0,
        event.accelerationIncludingGravity?.y ?? 0,
        event.accelerationIncludingGravity?.z ?? 0,
      )
      const rotation = average(
        event.rotationRate?.alpha ?? 0,
        event.rotationRate?.beta ?? 0,
        event.rotationRate?.gamma ?? 0,
      )
      handler({ acceleration, rotation })
    }

    window.addEventListener('devicemotion', listener, true)
    return () => window.removeEventListener('devicemotion', listener, true)
  },

  async startAudioFingerprinting(handler: AudioHandler, onPrompt?: PromptHandler) {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      onPrompt?.('Microphone not available in this environment.')
      return () => {}
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const audioCtx = new AudioContext()
      const source = audioCtx.createMediaStreamSource(stream)
      const analyser = audioCtx.createAnalyser()
      analyser.fftSize = 2048
      source.connect(analyser)

      const dataArray = new Uint8Array(analyser.frequencyBinCount)
      let isActive = true

      const tick = () => {
        if (!isActive) return
        analyser.getByteFrequencyData(dataArray)
        const mean =
          dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length
        handler({ intensity: Math.round(mean) })
        requestAnimationFrame(tick)
      }

      tick()

      return () => {
        isActive = false
        stream.getTracks().forEach((track) => track.stop())
        audioCtx.close()
      }
    } catch (error) {
      onPrompt?.('Microphone permission denied.')
      console.error(error)
      return () => {}
    }
  },

  sampleSignalStrength() {
    const randomBetween = (min: number, max: number) =>
      Math.round(Math.random() * (max - min) + min)
    return {
      wifi: randomBetween(-70, -30),
      bluetooth: randomBetween(-85, -40),
    }
  },
}
