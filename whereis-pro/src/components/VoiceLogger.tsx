import { useEffect, useMemo, useRef, useState } from 'react'
import { v4 as uuid } from 'uuid'
import type { ItemLog } from '../types'
import { voiceService } from '../services/voiceService'

interface VoiceLoggerProps {
  logs: ItemLog[]
  onLog: (log: ItemLog) => void
  onSearch: (item: string) => void
}

const quickItems = ['Keys', 'Wallet', 'Cigarettes', 'Phone', 'Bag']

const MicIcon = () => (
  <svg
    className="h-8 w-8"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden
  >
    <path
      d="M12 3C10.343 3 9 4.343 9 6V12C9 13.657 10.343 15 12 15C13.657 15 15 13.657 15 12V6C15 4.343 13.657 3 12 3Z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M6.5 11.5V12C6.5 15.038 8.962 17.5 12 17.5C15.038 17.5 17.5 15.038 17.5 12V11.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M12 17.5V21" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
)

export function VoiceLogger({ logs, onLog, onSearch }: VoiceLoggerProps) {
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState('')
  const stopRef = useRef<(() => void) | null>(null)

  useEffect(() => () => stopRef.current?.(), [])

  const filteredLogs = useMemo(() => {
    if (!filter) return logs
    return logs.filter((log) =>
      `${log.item} ${log.location}`.toLowerCase().includes(filter.toLowerCase()),
    )
  }, [logs, filter])

  const handleListen = () => {
    if (isListening) {
      stopRef.current?.()
      setIsListening(false)
      return
    }

    setError(null)
    stopRef.current = voiceService.startListening({
      onResult: (text, isFinal) => {
        setTranscript(text)
        if (isFinal) {
          setIsListening(false)
          const log = voiceService.buildLog(text)
          onLog(log)
        }
      },
      onError: (message) => {
        setError(message)
        setIsListening(false)
      },
    })
    setIsListening(true)
  }

  const handleManualSubmit = () => {
    if (!transcript.trim()) return
    const log: ItemLog = {
      id: uuid(),
      item: transcript.trim(),
      location: 'unspecified',
      timestamp: new Date().toISOString(),
      source: 'voice',
      confidence: 0.8,
    }
    onLog(log)
    setTranscript('')
  }

  return (
    <section className="glass-panel p-6 space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm uppercase text-white/60">Voice logging</p>
          <h2 className="text-2xl font-semibold">WhereIs Pro</h2>
        </div>
        <button
          onClick={handleListen}
          className={`h-16 w-16 rounded-full flex items-center justify-center transition-all shadow-glow ${
            isListening ? 'bg-error animate-pulse' : 'bg-primary'
          }`}
          aria-pressed={isListening}
        >
          <MicIcon />
        </button>
      </header>

      <div className="flex flex-wrap gap-2">
        {quickItems.map((item) => (
          <button
            key={item}
            onClick={() => onSearch(item)}
            className="px-3 py-2 rounded-full bg-white/10 text-sm text-white/80 hover:text-accent"
          >
            {item}
          </button>
        ))}
      </div>

      <div>
        <label htmlFor="transcript" className="text-xs uppercase text-white/50">
          Transcript
        </label>
        <textarea
          id="transcript"
          value={transcript}
          rows={2}
          placeholder="Say it or type it: Keys in car"
          onChange={(event) => setTranscript(event.target.value)}
          className="mt-2 w-full rounded-2xl bg-white/5 border border-white/10 text-white placeholder:text-white/40"
        />
        <div className="mt-2 flex gap-3">
          <button
            onClick={handleManualSubmit}
            className="flex-1 rounded-2xl bg-secondary py-2 font-semibold"
          >
            Save log
          </button>
          <button
            onClick={() => setTranscript('')}
            className="rounded-2xl border border-white/20 px-4"
          >
            Clear
          </button>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Voice history</h3>
          <input
            type="search"
            value={filter}
            className="rounded-full bg-white/10 border border-white/10 text-sm px-3 py-1"
            placeholder="Search logs"
            onChange={(event) => setFilter(event.target.value)}
          />
        </div>
        <ul className="mt-4 max-h-64 overflow-y-auto space-y-3">
          {filteredLogs.map((log) => (
            <li key={log.id} className="rounded-2xl bg-white/5 p-3">
              <p className="font-semibold capitalize">
                {log.item} → <span className="text-accent">{log.location}</span>
              </p>
              <p className="text-xs text-white/50">
                {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                {` - via ${log.source}`}
              </p>
            </li>
          ))}
          {!filteredLogs.length && (
            <p className="text-sm text-white/50">No logs yet. Start with the microphone.</p>
          )}
        </ul>
      </div>

      {error && <p className="text-sm text-error">{error}</p>}
    </section>
  )
}
