import { useEffect, useState } from 'react'
import { v4 as uuid } from 'uuid'
import type { AutoSensePrompt, SensorEvent } from '../types'
import { sensorService } from '../services/sensorService'

interface AutoSenseProps {
  events: SensorEvent[]
  onEvent: (event: SensorEvent) => void
  onPrompt: (prompt: AutoSensePrompt, accepted: boolean) => void
}

export function AutoSense({ events, onEvent, onPrompt }: AutoSenseProps) {
  const [isMotionActive, setMotionActive] = useState(false)
  const [isAudioActive, setAudioActive] = useState(false)
  const [motionSample, setMotionSample] = useState({ acceleration: 0, rotation: 0 })
  const [prompts, setPrompts] = useState<AutoSensePrompt[]>([])

  useEffect(() => () => sensorService.stopMotionTracking(), [])
  useEffect(() => () => sensorService.stopAudioFingerprinting(), [])

  const toggleMotion = async () => {
    if (isMotionActive) {
      sensorService.stopMotionTracking()
      setMotionActive(false)
      return
    }

    try {
      await sensorService.startMotionTracking((sample) => {
        setMotionSample({ acceleration: sample.acceleration, rotation: sample.rotation })
        if (sample.acceleration > 6) {
          createPrompt('keys', 'kitchen', 0.7)
        }
      })
      setMotionActive(true)
    } catch (error) {
      console.error(error)
    }
  }

  const toggleAudio = async () => {
    if (isAudioActive) {
      sensorService.stopAudioFingerprinting()
      setAudioActive(false)
      return
    }

    try {
      await sensorService.startAudioFingerprinting((prompt) => {
        setPrompts((prev) => [prompt, ...prev].slice(0, 3))
        const event = sensorService.createSensorEvent(prompt)
        onEvent(event)
      })
      setAudioActive(true)
    } catch (error) {
      console.error(error)
    }
  }

  const createPrompt = (item: string, location: string, confidence: number) => {
    const prompt: AutoSensePrompt = {
      id: uuid(),
      item,
      location,
      detectedAt: new Date().toISOString(),
      confidence,
    }
    setPrompts((prev) => [prompt, ...prev].slice(0, 3))
  }

  const handlePrompt = (prompt: AutoSensePrompt, accepted: boolean) => {
    setPrompts((prev) => prev.filter((entry) => entry.id !== prompt.id))
    onPrompt(prompt, accepted)
    if (accepted) {
      const event = sensorService.createSensorEvent(prompt)
      onEvent(event)
    }
  }

  return (
    <section className="glass-panel p-6 space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase text-white/50">AutoSense</p>
          <h2 className="text-2xl font-semibold">Sensor fusion</h2>
        </div>
        <div className="text-right text-sm text-white/60">
          <p>Acceleration: {motionSample.acceleration.toFixed(1)} m/s²</p>
          <p>Rotation: {motionSample.rotation.toFixed(1)}°/s</p>
        </div>
      </header>

      <div className="grid gap-3 md:grid-cols-2">
        <button
          onClick={toggleMotion}
          className={`rounded-2xl border px-4 py-4 text-left transition ${
            isMotionActive ? 'border-secondary text-secondary' : 'border-white/10 text-white'
          }`}
        >
          <p className="text-lg font-semibold">Motion</p>
          <p className="text-sm text-white/60">Accelerometer + gyroscope</p>
        </button>
        <button
          onClick={toggleAudio}
          className={`rounded-2xl border px-4 py-4 text-left transition ${
            isAudioActive ? 'border-accent text-accent' : 'border-white/10 text-white'
          }`}
        >
          <p className="text-lg font-semibold">Audio fingerprint</p>
          <p className="text-sm text-white/60">Detect jingles & rustles</p>
        </button>
      </div>

      <div>
        <h3 className="text-lg font-semibold">Prompts</h3>
        <ul className="mt-3 space-y-3">
          {prompts.map((prompt) => (
            <li key={prompt.id} className="rounded-2xl bg-white/5 p-3">
              <p className="font-semibold">
                Did you just put {prompt.item.toUpperCase()} in {prompt.location.toUpperCase()}?
              </p>
              <p className="text-xs text-white/50">
                Confidence {Math.round(prompt.confidence * 100)}%
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => handlePrompt(prompt, true)}
                  className="flex-1 rounded-2xl bg-success/80 py-2 font-semibold"
                >
                  Yes
                </button>
                <button
                  onClick={() => handlePrompt(prompt, false)}
                  className="flex-1 rounded-2xl border border-white/15 py-2"
                >
                  No
                </button>
              </div>
            </li>
          ))}
          {!prompts.length && (
            <p className="text-sm text-white/60">No prompts yet. Enable sensors to begin.</p>
          )}
        </ul>
      </div>

      <div>
        <h3 className="text-lg font-semibold">Recent detections</h3>
        <ul className="mt-3 space-y-2">
          {events.slice(0, 5).map((event) => (
            <li key={event.id} className="flex items-center justify-between rounded-2xl bg-white/5 px-4 py-3">
              <div>
                <p className="font-semibold capitalize">
                  {event.item} → <span className="text-accent">{event.location}</span>
                </p>
                <p className="text-xs text-white/50">
                  {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
              <span className="text-xs text-white/60">{Math.round(event.confidence * 100)}%</span>
            </li>
          ))}
          {!events.length && <p className="text-sm text-white/60">Awaiting detections.</p>}
        </ul>
      </div>
    </section>
  )
}
