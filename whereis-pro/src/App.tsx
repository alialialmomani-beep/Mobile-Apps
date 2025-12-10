import { type FormEvent, type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { v4 as uuid } from 'uuid'
import { AutoSense } from './components/AutoSense'
import { ARNavigation } from './components/ARNavigation'
import { HabitTracker } from './components/HabitTracker'
import { Heatmap } from './components/Heatmap'
import { IndoorMap } from './components/IndoorMap'
import { SearchResults } from './components/SearchResults'
import { VoiceLogger } from './components/VoiceLogger'
import { aiService } from './services/aiService'
import { locationService } from './services/locationService'
import { storageService } from './services/storageService'
import type {
  AppSettings,
  AutoSensePrompt,
  HabitRoutine,
  HeatmapPoint,
  ItemLog,
  PredictionResult,
  RoomDefinition,
  SensorEvent,
  TabKey,
} from './types'

const baseRooms: RoomDefinition[] = [
  { id: 'living-room', name: 'Living Room', width: 4, height: 3, position: [0, 0] },
  { id: 'kitchen', name: 'Kitchen', width: 3, height: 2, position: [-4, 0] },
  { id: 'bedroom', name: 'Bedroom', width: 3, height: 3, position: [4, 0] },
  { id: 'balcony', name: 'Balcony', width: 2, height: 1.5, position: [4, -3] },
  { id: 'entryway', name: 'Entryway', width: 2, height: 1.5, position: [-2, -3] },
]

const tabs: Array<{ key: TabKey; label: string }> = [
  { key: 'home', label: 'Home' },
  { key: 'logs', label: 'Voice Logs' },
  { key: 'habits', label: 'Habits' },
  { key: 'heatmap', label: 'Heatmap' },
  { key: 'settings', label: 'Settings' },
]

const defaultSettings: AppSettings = {
  autosenseEnabled: true,
  notificationsEnabled: false,
  householdSharing: false,
  predictiveAlerts: true,
}

function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('home')
  const [voiceLogs, setVoiceLogs] = useState<ItemLog[]>([])
  const [habits, setHabits] = useState<HabitRoutine[]>([])
  const [sensorEvents, setSensorEvents] = useState<SensorEvent[]>([])
  const [prediction, setPrediction] = useState<PredictionResult | null>(null)
  const [rooms, setRooms] = useState<RoomDefinition[]>(baseRooms)
  const [settings, setSettings] = useState<AppSettings>(defaultSettings)
  const [searchInput, setSearchInput] = useState('')
  const [currentLocation, setCurrentLocation] = useState('balcony')
  const [statusMessage, setStatusMessage] = useState('Ready for voice logging')
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    const bootstrap = async () => {
      const [savedLogs, savedHabits, savedEvents, savedRooms] = await Promise.all([
        storageService.getItemLogs(),
        storageService.getHabits(),
        storageService.getSensorEvents(),
        storageService.getRooms(),
      ])

      setVoiceLogs(savedLogs)
      setHabits(savedHabits)
      setSensorEvents(savedEvents)
      if (savedRooms?.length) {
        setRooms(savedRooms)
      } else {
        await storageService.saveRooms(baseRooms)
      }
      setIsReady(true)
    }

    bootstrap()
  }, [])

  useEffect(() => {
    const updateOnline = () => setIsOnline(navigator.onLine)
    window.addEventListener('online', updateOnline)
    window.addEventListener('offline', updateOnline)
    return () => {
      window.removeEventListener('online', updateOnline)
      window.removeEventListener('offline', updateOnline)
    }
  }, [])

  useEffect(() => {
    if (!navigator.geolocation) return
    try {
      const stop = locationService.trackPosition((snapshot) => {
        if (snapshot.room) {
          setCurrentLocation(snapshot.room)
        }
      })
      return () => stop?.()
    } catch (error) {
      console.warn('Location tracking unavailable', error)
    }
    return undefined
  }, [])

  const requestNotifications = useCallback(async () => {
    if (!('Notification' in window)) return
    if (Notification.permission === 'granted') return
    await Notification.requestPermission()
  }, [])

  useEffect(() => {
    if (settings.notificationsEnabled) {
      requestNotifications()
    }
  }, [settings.notificationsEnabled, requestNotifications])

  const handleVoiceLog = useCallback(async (log: ItemLog) => {
    await storageService.addItemLog(log)
    setVoiceLogs((previous) => [log, ...previous].slice(0, 100))
    setStatusMessage(`Logged: ${log.item} → ${log.location}`)
  }, [])

  const handleHabitSave = useCallback(async (habit: HabitRoutine) => {
    await storageService.upsertHabit(habit)
    setHabits((previous) => [habit, ...previous])
  }, [])

  const handleHabitDelete = useCallback(async (id: string) => {
    await storageService.deleteHabit(id)
    setHabits((previous) => previous.filter((habit) => habit.id !== id))
  }, [])

  const handleSensorEvent = useCallback(async (event: SensorEvent) => {
    await storageService.addSensorEvent(event)
    setSensorEvents((previous) => [event, ...previous].slice(0, 50))
  }, [])

  const handlePrompt = useCallback(
    async (prompt: AutoSensePrompt, accepted: boolean) => {
      if (!accepted) return
      const log: ItemLog = {
        id: prompt.id,
        item: prompt.item,
        location: prompt.location,
        timestamp: prompt.detectedAt,
        source: 'autosense',
        confidence: prompt.confidence,
      }
      await storageService.addItemLog(log)
      setVoiceLogs((previous) => [log, ...previous])
      setStatusMessage(`AutoSense confirmed: ${log.item} → ${log.location}`)
    },
    [],
  )

  const runPrediction = useCallback(
    async (query: string) => {
      const normalized = query.trim()
      if (!normalized) return
      const result = await aiService.predictItemLocation(
        normalized,
        voiceLogs,
        habits,
        sensorEvents,
        rooms,
      )
      setPrediction(result)
      setActiveTab('home')
    },
    [habits, rooms, sensorEvents, voiceLogs],
  )

  const handleSearchSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setStatusMessage('Analyzing patterns...')
    await runPrediction(searchInput)
  }

  const confirmLocation = useCallback(
    async (location: string) => {
      if (!prediction) return
      await aiService.confirmPrediction(prediction.item, location.toLowerCase())
      const log: ItemLog = {
        id: uuid(),
        item: prediction.item,
        location,
        timestamp: new Date().toISOString(),
        source: 'autosense',
        confidence: 1,
      }
      await storageService.addItemLog(log)
      setVoiceLogs((previous) => [log, ...previous])
      setStatusMessage(`Confirmed placement in ${location}`)
    },
    [prediction],
  )

  const heatmapPoints: HeatmapPoint[] = useMemo(() => {
    const placementPoints = voiceLogs.slice(0, 15).map((log, index) => ({
      id: `${log.id}-item`,
      x: ((index % 4) + 1) / 5,
      y: (Math.floor(index / 4) + 1) / 5,
      value: Math.round(log.confidence * 100),
      label: log.location,
      layer: 'items' as const,
      timestamp: log.timestamp,
    }))

    const movementPoints = sensorEvents.slice(0, 15).map((event, index) => ({
      id: `${event.id}-movement`,
      x: ((index % 5) + 1) / 6,
      y: (Math.floor(index / 5) + 1) / 6,
      value: Math.round(event.signal),
      label: event.location,
      layer: 'movement' as const,
      timestamp: event.timestamp,
    }))

    const probabilityPoints = (prediction?.predictions || []).map((entry, index) => ({
      id: `${entry.location}-${index}`,
      x: 0.2 + index * 0.25,
      y: 0.3,
      value: Math.round(entry.probability * 100),
      label: entry.location,
      layer: 'probability' as const,
      timestamp: new Date().toISOString(),
    }))

    return [...movementPoints, ...placementPoints, ...probabilityPoints]
  }, [prediction, sensorEvents, voiceLogs])

  const toggleSetting = (key: keyof AppSettings) => {
    setSettings((previous) => ({
      ...previous,
      [key]: !previous[key],
    }))
  }

  const homeTab = (
    <div className="space-y-4">
      <div className="glass-panel p-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 md:flex-row">
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Where are my cigarettes?"
            className="flex-1 rounded-2xl bg-white/5 border border-white/10 px-4 py-3"
          />
          <button type="submit" className="rounded-2xl bg-accent px-6 py-3 font-semibold text-black">
            Predict
          </button>
        </form>
        <p className="mt-3 text-sm text-white/60">{statusMessage}</p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs text-white/60">
          {['Phase 1: Voice', 'Phase 2: Habits', 'Phase 3: AutoSense', 'Phase 4: Mapping', 'Phase 5: AR'].map(
            (phase) => (
              <span key={phase} className="rounded-full bg-white/5 px-3 py-1">
                {phase}
              </span>
            ),
          )}
        </div>
      </div>
      <IndoorMap rooms={rooms} predictions={prediction} currentLocation={currentLocation} />
      <SearchResults
        result={prediction}
        onConfirm={confirmLocation}
        onNavigate={(location) => setStatusMessage(`Guiding to ${location}`)}
      />
      <AutoSense events={sensorEvents} onEvent={handleSensorEvent} onPrompt={handlePrompt} />
      <ARNavigation targetLocation={prediction?.predictions[0]?.location} />
    </div>
  )

  const logsTab = (
    <VoiceLogger
      logs={voiceLogs}
      onLog={(log) => {
        void handleVoiceLog(log)
      }}
      onSearch={(query) => {
        setSearchInput(query)
        void runPrediction(query)
      }}
    />
  )

  const habitsTab = (
    <HabitTracker
      habits={habits}
      onSave={(habit) => {
        void handleHabitSave(habit)
      }}
      onDelete={(id) => {
        void handleHabitDelete(id)
      }}
      trackedItem={prediction?.item}
    />
  )

  const heatmapTab = <Heatmap data={heatmapPoints} />

  const settingsTab = (
    <div className="space-y-4">
      <section className="glass-panel p-6 space-y-4">
        <header>
          <p className="text-xs uppercase text-white/50">FinderNet</p>
          <h2 className="text-2xl font-semibold">Household network</h2>
        </header>
        <p className="text-sm text-white/70">
          Broadcast a question to your family or roommates. They can reply with a note or photo so
          you always know who last touched an item.
        </p>
        <button className="w-full rounded-2xl bg-secondary py-3 font-semibold">
          Ask "Has anyone seen my keys?"
        </button>
        <p className="text-xs text-white/50">Gamification: +10 pts for each helpful reply.</p>
      </section>
      <section className="glass-panel p-6 space-y-4">
        <h2 className="text-xl font-semibold">PredictLoss safeguards</h2>
        <ul className="space-y-3 text-sm text-white/80">
          {[
            'Detect rushing patterns',
            'Prompt after phone calls',
            'Geofence before leaving home',
          ].map((item) => (
            <li key={item} className="flex items-center justify-between">
              <span>{item}</span>
              <span className="text-success">Active</span>
            </li>
          ))}
        </ul>
        <button className="w-full rounded-2xl border border-white/20 py-3">Customize checklist</button>
      </section>
      <section className="glass-panel p-6 space-y-4">
        <h2 className="text-xl font-semibold">Loss insurance</h2>
        <p className="text-sm text-white/70">
          Premium protection for $4.99/month. If WhereIs Pro cannot locate an item within 24 hours
          you receive a $50 credit.
        </p>
        <button className="w-full rounded-2xl bg-accent py-3 font-semibold text-black">
          Enable premium
        </button>
      </section>
      <section className="glass-panel p-6 space-y-3">
        {(
          [
            { key: 'autosenseEnabled', label: 'AutoSense background sync' },
            { key: 'notificationsEnabled', label: 'Reminder notifications' },
            { key: 'householdSharing', label: 'FinderNet sharing' },
            { key: 'predictiveAlerts', label: 'PredictLoss alerts' },
          ] as Array<{ key: keyof AppSettings; label: string }>
        ).map((setting) => (
          <label key={setting.key} className="flex items-center justify-between text-sm text-white/70">
            <span>{setting.label}</span>
            <input
              type="checkbox"
              checked={settings[setting.key]}
              onChange={() => toggleSetting(setting.key)}
              className="h-5 w-5 rounded border-white/30 bg-white/10"
            />
          </label>
        ))}
      </section>
    </div>
  )

  const content: Record<TabKey, ReactNode> = {
    home: homeTab,
    logs: logsTab,
    habits: habitsTab,
    heatmap: heatmapTab,
    settings: settingsTab,
  }

  return (
    <div className="min-h-screen bg-transparent pb-32 text-white">
      <main className="mx-auto flex max-w-5xl flex-col gap-4 p-4 md:p-8">
        <header className="glass-panel flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase text-white/50">AI-Powered item finder</p>
            <h1 className="text-3xl font-semibold">WhereIs Pro</h1>
            <p className="text-sm text-white/60">
              {isOnline ? 'Online sync enabled' : 'Offline mode - data stored locally'}
            </p>
          </div>
          <div className="text-sm text-white/60">
            <p>Current location: {currentLocation}</p>
            <p>Logs stored: {voiceLogs.length}</p>
          </div>
        </header>

        {!isReady ? <p className="text-center text-white/60">Preparing sensors…</p> : content[activeTab]}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 border-t border-white/5 bg-surface/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-3xl justify-between px-4 py-3">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              className={`tab-button ${activeTab === tab.key ? 'tab-button-active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}

export default App
