import { useEffect, useMemo, useState } from 'react'
import { v4 as uuid } from 'uuid'
import {
  AutoSense,
  HabitTracker,
  Heatmap,
  IndoorMap,
  VoiceLogger,
  SearchResults,
  ARNavigation,
} from '@/components'
import { aiService } from '@/services/aiService'
import { storageService } from '@/services/storageService'
import { heatmapGenerator } from '@/utils/heatmapGenerator'
import { patternRecognition } from '@/utils/patternRecognition'
import type {
  FeatureToggles,
  FinderNetMessage,
  HabitRoutine,
  HeatmapCell,
  ItemLog,
  PredictionResult,
  QuickItemShortcut,
  SensorDetection,
  VoiceLogInput,
} from '@/types'

const tabs = [
  { id: 'home', label: 'Home', icon: '🏠' },
  { id: 'voice', label: 'Voice', icon: '🎙️' },
  { id: 'habits', label: 'Habits', icon: '📆' },
  { id: 'heatmap', label: 'Heatmap', icon: '🔥' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
]

const shortcuts: QuickItemShortcut[] = [
  { id: 'keys', label: 'Keys', icon: '🔑', item: 'keys' },
  { id: 'wallet', label: 'Wallet', icon: '👛', item: 'wallet' },
  { id: 'cigs', label: 'Cigs', icon: '🚬', item: 'cigarettes' },
  { id: 'phone', label: 'Phone', icon: '📱', item: 'phone' },
]

const defaultToggles: FeatureToggles = {
  voiceLogging: true,
  habitTracking: true,
  autoSense: true,
  indoorMapping: true,
  heatmaps: true,
  arNavigation: true,
  finderNet: true,
  predictLoss: true,
}

export const App = () => {
  const [activeTab, setActiveTab] = useState('home')
  const [voiceLogs, setVoiceLogs] = useState<ItemLog[]>([])
  const [habits, setHabits] = useState<HabitRoutine[]>([])
  const [sensorEvents, setSensorEvents] = useState<SensorDetection[]>([])
  const [heatmapCells, setHeatmapCells] = useState<HeatmapCell[]>([])
  const [prediction, setPrediction] = useState<PredictionResult | null>(null)
  const [featureToggles, setFeatureToggles] = useState(defaultToggles)
  const [finderNetMessages, setFinderNetMessages] = useState<FinderNetMessage[]>([])
  const [composeMessage, setComposeMessage] = useState('Has anyone seen my keys?')
  const [notificationStatus, setNotificationStatus] =
    useState<NotificationPermission | 'unsupported'>('default')

  useEffect(() => {
    const bootstrap = async () => {
      const [logs, routines, detections, heatmap] = await Promise.all([
        storageService.getVoiceLogs(),
        storageService.getHabits(),
        storageService.getSensorDetections(),
        storageService.getHeatmapCells(),
      ])
      setVoiceLogs(logs)
      setHabits(routines)
      setSensorEvents(detections)
      if (!heatmap.length) {
        const base = heatmapGenerator.baseLayout()
        await storageService.seedHeatmap(base)
        setHeatmapCells(base)
      } else {
        setHeatmapCells(heatmap)
      }
    }
    bootstrap()
  }, [])

  const updateHeatmapWithLogs = async (logs: ItemLog[]) => {
    const placementCells = heatmapGenerator.fromLogs(logs)
    const existing = await storageService.getHeatmapCells()
    const preserved = existing.filter((cell) => cell.type !== 'item')
    const combined = [...preserved, ...placementCells]
    setHeatmapCells(combined)
    await storageService.putHeatmapCells(combined)
  }

  const handleAddLog = async (payload: VoiceLogInput) => {
    const entry: ItemLog = {
      id: uuid(),
      item: payload.item.toLowerCase(),
      location: payload.location.toLowerCase(),
      timestamp: new Date().toISOString(),
      source: payload.source ?? 'voice',
      confidence: payload.confidence ?? 1,
      note: payload.note,
    }
    await storageService.saveVoiceLog(entry)
    const logs = await storageService.getVoiceLogs()
    setVoiceLogs(logs)
    await updateHeatmapWithLogs(logs)
  }

  const handleCreateHabit = async (
    payload: Omit<HabitRoutine, 'id' | 'lastUpdated'>,
  ) => {
    const habit: HabitRoutine = {
      ...payload,
      id: uuid(),
      lastUpdated: new Date().toISOString(),
    }
    await storageService.saveHabit(habit)
    const routines = await storageService.getHabits()
    setHabits(routines)
  }

  const handleAutoSenseConfirm = async (payload: VoiceLogInput & { pattern: string }) => {
    const detection: SensorDetection = {
      id: uuid(),
      item: payload.item,
      location: payload.location,
      timestamp: new Date().toISOString(),
      source: 'autosense',
      confidence: payload.confidence ?? 0.8,
      pattern: payload.pattern,
      note: payload.note,
      strength: payload.confidence ?? 0.8,
    }
    await storageService.saveSensorDetection(detection)
    setSensorEvents(await storageService.getSensorDetections())
    await handleAddLog(payload)
  }

  const handlePredict = async (item: string) => {
    const result = await aiService.predict({
      item,
      voiceLogs,
      habits,
      sensorEvents,
      heatmapCells,
    })
    setPrediction(result)
  }

  const handleReinforce = async (location: string) => {
    const updated = aiService.reinforceLocation(location, heatmapCells)
    setHeatmapCells(updated)
    await storageService.putHeatmapCells(updated)
  }

  const predictiveBanner = useMemo(() => {
    if (!featureToggles.predictLoss) return null
    return patternRecognition.detectPredictLossTriggers(voiceLogs)
  }, [voiceLogs, featureToggles.predictLoss])

  const handleFinderNetPost = (message: string) => {
    if (!message.trim()) return
    const entry: FinderNetMessage = {
      id: uuid(),
      author: 'You',
      message,
      timestamp: new Date().toISOString(),
    }
    setFinderNetMessages((prev) => [entry, ...prev].slice(0, 10))
  }

  const renderHome = () => (
    <div className="space-y-6">
      {featureToggles.indoorMapping && (
        <IndoorMap predictions={prediction?.predictions ?? []} heatmap={heatmapCells} />
      )}
      <div className="grid gap-6 md:grid-cols-2">
        <SearchResults
          result={prediction}
          shortcuts={shortcuts}
          onSearch={handlePredict}
          onConfirmLocation={handleReinforce}
        />
        <VoiceLogger logs={voiceLogs} onAddLog={handleAddLog} variant="compact" />
      </div>
      {featureToggles.autoSense && (
        <AutoSense detections={sensorEvents} onConfirmDetection={handleAutoSenseConfirm} />
      )}
    </div>
  )

  const renderVoice = () => (
    <VoiceLogger logs={voiceLogs} onAddLog={handleAddLog} variant="full" />
  )

  const renderHabits = () => (
    <HabitTracker habits={habits} onCreateHabit={handleCreateHabit} />
  )

  const renderHeatmap = () =>
    featureToggles.heatmaps ? (
      <Heatmap data={heatmapCells} title="Probability heatmap" />
    ) : (
      <p className="rounded-3xl bg-slate-900/70 p-6 text-sm text-slate-400">
        Enable heatmaps in settings to view analytics.
      </p>
    )

  const renderSettings = () => (
    <section className="space-y-6">
      <div className="rounded-3xl bg-slate-900/70 p-4">
        <h3 className="text-lg font-semibold text-white">Feature toggles</h3>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {(Object.entries(featureToggles) as [keyof FeatureToggles, boolean][]).map(([key, enabled]) => {
            const label = key.replace(/([A-Z])/g, ' $1')
            return (
              <label
                key={key}
                className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-800/50 px-4 py-3 text-sm capitalize"
              >
                {label}
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(event) =>
                    setFeatureToggles((prev) => ({
                      ...prev,
                      [key]: event.target.checked,
                    }))
                  }
                  className="h-5 w-5 rounded accent-secondary"
                />
              </label>
            )
          })}
        </div>
      </div>

      {featureToggles.finderNet && (
        <div className="rounded-3xl bg-slate-900/70 p-4">
          <h3 className="text-lg font-semibold text-white">FinderNet</h3>
          <p className="text-sm text-slate-400">Broadcast to roommates or family.</p>
          <div className="mt-3 flex gap-2">
            <input
              placeholder="Has anyone seen my keys?"
              className="flex-1 rounded-2xl border border-white/10 bg-slate-800/60 px-4 py-2 text-white"
              value={composeMessage}
              onChange={(event) => setComposeMessage(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  handleFinderNetPost(composeMessage)
                  setComposeMessage('')
                }
              }}
            />
            <button
              onClick={() => {
                handleFinderNetPost(composeMessage)
                setComposeMessage('')
              }}
              className="rounded-2xl bg-secondary px-4 py-2 font-semibold text-white"
            >
              Send
            </button>
          </div>
          <ul className="mt-4 space-y-2 text-sm text-white">
            {finderNetMessages.map((msg) => (
              <li key={msg.id} className="rounded-2xl bg-slate-800/50 px-4 py-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{msg.author}</span>
                  <span className="text-xs text-slate-400">
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p>{msg.message}</p>
              </li>
            ))}
            {!finderNetMessages.length && (
              <li className="text-slate-500">No messages yet.</li>
            )}
          </ul>
        </div>
      )}

      {featureToggles.arNavigation && (
        <ARNavigation target={prediction?.predictions[0]} />
      )}

      <div className="rounded-3xl bg-slate-900/70 p-4">
        <h3 className="text-lg font-semibold text-white">PredictLoss reminders</h3>
        <p className="text-sm text-slate-400">
          Receive push notifications when rushing, leaving geofences, or finishing calls.
        </p>
        <button
          onClick={async () => {
            if (typeof Notification === 'undefined') {
              setNotificationStatus('unsupported')
              return
            }
            const permission = await Notification.requestPermission()
            setNotificationStatus(permission)
          }}
          className="mt-3 rounded-2xl bg-primary px-4 py-2 font-semibold text-white"
        >
          Enable reminders
        </button>
        <p className="mt-2 text-xs text-slate-400">
          Status:{' '}
          {notificationStatus === 'unsupported'
            ? 'Not supported on this device'
            : notificationStatus}
        </p>
      </div>

      <div className="rounded-3xl border border-amber-500/30 bg-amber-500/10 p-4 text-white">
        <h3 className="text-lg font-semibold">Loss Insurance</h3>
        <p className="text-sm text-amber-200">
          Premium $4.99/month • $50 credit if the AI cannot find your item in 24 hours.
        </p>
        <button className="mt-3 rounded-2xl bg-amber-500 px-4 py-2 font-semibold text-black">
          Start free trial
        </button>
      </div>
    </section>
  )

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'home':
        return renderHome()
      case 'voice':
        return renderVoice()
      case 'habits':
        return renderHabits()
      case 'heatmap':
        return renderHeatmap()
      case 'settings':
        return renderSettings()
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-background px-3 pb-24 pt-6 text-white sm:px-6">
      <header className="mx-auto max-w-5xl">
        <div className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-gradient-to-r from-primary/70 to-secondary/70 p-6">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-white/70">WhereIs Pro</p>
            <h1 className="text-3xl font-bold">AI-powered item finder</h1>
          </div>
          <p className="text-sm text-white/80">
            Voice logging • Habit intelligence • AutoSense sensors • Predictive heatmaps
          </p>
          {predictiveBanner && (
            <div className="rounded-2xl bg-error/30 px-4 py-2 text-sm font-semibold text-white">
              {predictiveBanner}
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto mt-6 max-w-5xl space-y-6">{renderActiveTab()}</main>

      <nav className="fixed bottom-4 left-1/2 z-10 flex w-[90%] max-w-md -translate-x-1/2 items-center justify-between rounded-full border border-white/10 bg-slate-900/90 px-4 py-3 text-sm shadow-2xl shadow-black/40">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-xs font-semibold ${
              activeTab === tab.id ? 'bg-secondary/20 text-secondary' : 'text-white/70'
            }`}
          >
            <span>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </nav>
    </div>
  )
}

export default App
