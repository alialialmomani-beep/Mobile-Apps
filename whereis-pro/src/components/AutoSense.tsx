import { useEffect, useState } from 'react'
import type { SensorDetection, VoiceLogInput } from '@/types'
import { sensorService } from '@/services/sensorService'
import { locationService } from '@/services/locationService'

interface AutoSenseProps {
  detections: SensorDetection[]
  onConfirmDetection: (payload: VoiceLogInput & { pattern: string }) => Promise<void>
}

export const AutoSense = ({ detections, onConfirmDetection }: AutoSenseProps) => {
  const [motionStrength, setMotionStrength] = useState(0)
  const [audioIntensity, setAudioIntensity] = useState(0)
  const [prompt, setPrompt] = useState<string | null>(null)
  const [suggestedItem, setSuggestedItem] = useState('keys')
  const [suggestedLocation, setSuggestedLocation] = useState('kitchen')
  const [confidence, setConfidence] = useState(0.5)

  useEffect(() => {
    let stopMotion = () => {}
    let stopAudio = () => {}

    sensorService.ensureMotionPermission().then((granted) => {
      if (!granted) return
      stopMotion = sensorService.startMotionMonitor(({ acceleration }) => {
        setMotionStrength(Number(acceleration.toFixed(2)))
      })
    })

    ;(async () => {
      stopAudio = await sensorService.startAudioFingerprinting(({ intensity }) => {
        setAudioIntensity(intensity)
      })
    })()

    return () => {
      stopMotion()
      stopAudio()
    }
  }, [])

  useEffect(() => {
    if (prompt) return
    if (motionStrength <= 1.2 && audioIntensity <= 40) return
    const signal = sensorService.sampleSignalStrength()
    const room = locationService.estimateRoomFromSignals(signal)
    const item = signal.bluetooth > -60 ? 'keys' : 'wallet'
    setSuggestedLocation(room)
    setSuggestedItem(item)
    setConfidence(Math.min(0.95, Math.random() * 0.4 + 0.5))
    setPrompt(`Did you just put ${item.toUpperCase()} in ${room.toUpperCase()}?`)
  }, [audioIntensity, motionStrength, prompt])

  const handleConfirm = async (confirmed: boolean) => {
    if (!prompt) return
    if (confirmed) {
      await onConfirmDetection({
        item: suggestedItem,
        location: suggestedLocation,
        confidence,
        source: 'autosense',
        note: 'AutoSense confirmation',
        pattern: `${motionStrength.toFixed(1)}g/${audioIntensity}`,
      })
    }
    setPrompt(null)
  }

  return (
    <section className="space-y-4 rounded-3xl border border-white/10 bg-slate-900/70 p-4">
      <header className="flex items-center justify-between text-white">
        <div>
          <p className="text-xs uppercase text-secondary">AutoSense</p>
          <h3 className="text-xl font-semibold">Sensor radar</h3>
        </div>
        <span className="text-xs text-slate-400">Motion &amp; audio</span>
      </header>

      <div className="grid grid-cols-2 gap-3 text-sm text-white">
        <div className="rounded-2xl bg-slate-800/60 p-3">
          <p className="text-xs text-slate-400">Motion pattern</p>
          <p className="text-2xl font-semibold">{motionStrength.toFixed(2)}g</p>
        </div>
        <div className="rounded-2xl bg-slate-800/60 p-3">
          <p className="text-xs text-slate-400">Audio intensity</p>
          <p className="text-2xl font-semibold">{audioIntensity}</p>
        </div>
      </div>

      {prompt && (
        <div className="rounded-3xl border border-secondary/30 bg-secondary/20 p-4 text-white">
          <p className="font-semibold">{prompt}</p>
          <p className="text-sm text-white/70">Confidence {(confidence * 100).toFixed(0)}%</p>
          <div className="mt-3 flex gap-3">
            <button
              onClick={() => handleConfirm(true)}
              className="flex-1 rounded-2xl bg-secondary py-2 font-semibold text-white"
            >
              Yes
            </button>
            <button
              onClick={() => handleConfirm(false)}
              className="flex-1 rounded-2xl border border-white/20 py-2 font-semibold text-white"
            >
              No
            </button>
          </div>
        </div>
      )}

      <div>
        <h4 className="text-sm font-semibold uppercase text-slate-400">
          Recent detections
        </h4>
        <ul className="mt-2 space-y-2 text-sm text-white">
          {detections.map((detection) => (
            <li
              key={detection.id}
              className="rounded-2xl border border-white/5 bg-slate-800/50 px-3 py-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold capitalize">{detection.item}</span>
                <span className="text-xs text-slate-400">
                  {(detection.confidence * 100).toFixed(0)}%
                </span>
              </div>
              <p className="text-secondary">{detection.location}</p>
              <p className="text-xs text-slate-500">Pattern {detection.pattern}</p>
            </li>
          ))}
          {!detections.length && (
            <li className="text-sm text-slate-500">
              Move around with your device to train AutoSense.
            </li>
          )}
        </ul>
      </div>
    </section>
  )
}
