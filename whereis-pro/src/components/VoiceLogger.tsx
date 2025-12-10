import { useEffect, useMemo, useState } from 'react'
import { format } from 'date-fns'
import { voiceService } from '@/services/voiceService'
import type { ItemLog, VoiceLogInput } from '@/types'

const parseTranscript = (transcript: string) => {
  const pattern = /(.*?)(?:\s+in\s+|\s+on\s+|\s+at\s+)(.*)/i
  const match = transcript.match(pattern)
  if (!match) {
    return {
      item: transcript.trim(),
      location: 'unknown',
    }
  }
  return {
    item: match[1].trim(),
    location: match[2].trim(),
  }
}

interface VoiceLoggerProps {
  logs: ItemLog[]
  onAddLog: (payload: VoiceLogInput) => Promise<void>
  variant?: 'compact' | 'full'
}

export const VoiceLogger = ({
  logs,
  onAddLog,
  variant = 'full',
}: VoiceLoggerProps) => {
  const [search, setSearch] = useState('')
  const [listening, setListening] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const filteredLogs = useMemo(() => {
    if (!search) return logs
    const lowered = search.toLowerCase()
    return logs.filter(
      (log) =>
        log.item.toLowerCase().includes(lowered) ||
        log.location.toLowerCase().includes(lowered),
    )
  }, [logs, search])

  useEffect(
    () => () => {
      voiceService.stop()
    },
    [],
  )

  const handleVoiceCapture = () => {
    if (!voiceService.isSupported()) {
      setMessage('Speech recognition is not supported in this browser.')
      return
    }
    setListening(true)
    voiceService.start(
      async (result) => {
        const payload = parseTranscript(result.transcript)
        await onAddLog({
          item: payload.item,
          location: payload.location,
          confidence: result.confidence || 1,
          source: 'voice',
          note: 'Voice capture',
        })
        setMessage(
          `Logged: ${payload.item} → ${payload.location} → ${format(new Date(), 'h:mm a')}`,
        )
        setListening(false)
      },
      (error) => {
        setListening(false)
        setMessage(error)
      },
      { continuous: false },
    )
  }

  const handleQuickManualLog = async () => {
    await onAddLog({
      item: 'keys',
      location: 'kitchen counter',
      confidence: 0.8,
      source: 'voice',
      note: 'Quick log shortcut',
    })
    setMessage('Logged: Keys → Kitchen counter')
  }

  return (
    <section className="space-y-4">
      <div
        className={`glass-panel rounded-3xl p-4 shadow-glow ${
          variant === 'compact' ? 'sm:p-4' : 'sm:p-6'
        }`}
      >
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs uppercase tracking-wide text-secondary/80">Voice logging</p>
              <h2 className="text-xl font-semibold text-white">WhereIs Pro</h2>
            </div>
            <button
              onClick={handleQuickManualLog}
              className="rounded-full bg-secondary/20 px-3 py-1 text-xs font-semibold text-secondary"
            >
              Quick log
            </button>
          </div>
          <button
            onClick={handleVoiceCapture}
            className={`mx-auto flex h-24 w-24 items-center justify-center rounded-full text-sm font-semibold text-white transition-all ${
              listening
                ? 'bg-error shadow-glow animate-pulse'
                : 'bg-primary hover:bg-primary/90 shadow-lg'
            }`}
          >
            {listening ? 'Listening...' : 'Tap to log'}
          </button>
          {message && (
            <p className="text-center text-sm text-white/70" aria-live="polite">
              {message}
            </p>
          )}
          {variant === 'full' && (
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search logs by item or location"
              className="rounded-2xl border border-primary/30 bg-transparent px-4 py-2 text-white placeholder:text-slate-400"
            />
          )}
        </div>
      </div>

      {variant === 'full' && (
        <div className="rounded-3xl bg-slate-900/60 p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">Voice log history</h3>
            <span className="text-sm text-slate-400">{filteredLogs.length} entries</span>
          </div>
          <ul className="mt-4 space-y-3">
            {filteredLogs.map((log) => (
              <li
                key={log.id}
                className="rounded-2xl border border-white/5 bg-slate-800/60 px-4 py-3 text-sm text-white"
              >
                <div className="flex items-center justify-between">
                  <p className="font-semibold capitalize">{log.item}</p>
                  <span className="text-xs text-slate-400">
                    {format(new Date(log.timestamp), 'h:mm a')}
                  </span>
                </div>
                <p className="text-secondary">{log.location}</p>
                <p className="text-xs text-slate-400">{log.source.toUpperCase()}</p>
              </li>
            ))}
            {!filteredLogs.length && (
              <li className="text-center text-sm text-slate-500">
                Start logging items with the microphone button.
              </li>
            )}
          </ul>
        </div>
      )}
    </section>
  )
}
