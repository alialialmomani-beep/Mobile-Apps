import { useState } from 'react'
import type { FormEvent } from 'react'
import type { PredictionResult, QuickItemShortcut } from '@/types'

interface SearchResultsProps {
  result: PredictionResult | null
  shortcuts: QuickItemShortcut[]
  onSearch: (item: string) => Promise<void>
  onConfirmLocation?: (location: string) => void
}

export const SearchResults = ({
  result,
  shortcuts,
  onSearch,
  onConfirmLocation,
}: SearchResultsProps) => {
  const [query, setQuery] = useState('cigarettes')
  const [pending, setPending] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setPending(true)
    try {
      await onSearch(query)
    } finally {
      setPending(false)
    }
  }

  const handleShortcut = async (item: string) => {
    setQuery(item)
    setPending(true)
    try {
      await onSearch(item)
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="space-y-4 rounded-3xl bg-slate-900/70 p-4 text-white md:p-6">
      <form onSubmit={handleSubmit} className="space-y-3">
        <label className="flex flex-col gap-2 text-sm">
          <span className="text-xs uppercase tracking-wide text-slate-400">
            Where is my...
          </span>
          <div className="flex gap-2">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="cigarettes, keys, wallet..."
              className="flex-1 rounded-2xl border border-white/10 bg-slate-800/60 px-4 py-2 text-white"
            />
            <button
              type="submit"
              className="rounded-2xl bg-primary px-6 py-2 font-semibold text-white"
              disabled={pending}
            >
              {pending ? 'Thinking...' : 'Predict'}
            </button>
          </div>
        </label>
      </form>

      <div className="flex flex-wrap gap-2">
        {shortcuts.map((shortcut) => (
          <button
            key={shortcut.id}
            onClick={() => handleShortcut(shortcut.item)}
            className="rounded-full border border-white/10 px-3 py-1 text-xs uppercase tracking-wide text-white/80"
          >
            {shortcut.icon} {shortcut.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {result ? (
          result.predictions.map((prediction) => (
            <div
              key={prediction.location}
              className="rounded-2xl border border-white/10 bg-slate-800/60 p-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase text-secondary">Location</p>
                  <p className="text-xl font-semibold capitalize">{prediction.location}</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold">{(prediction.probability * 100).toFixed(0)}%</p>
                  <p className="text-xs text-slate-400">confidence</p>
                </div>
              </div>
              <p className="mt-2 text-sm text-slate-300">{prediction.reason}</p>
              {onConfirmLocation && (
                <button
                  onClick={() => onConfirmLocation(prediction.location)}
                  className="mt-3 rounded-2xl bg-secondary/30 px-3 py-1 text-sm font-semibold text-secondary"
                >
                  Confirm
                </button>
              )}
            </div>
          ))
        ) : (
          <p className="text-sm text-slate-400">
            Ask the AI where your items are to see probability heatmaps.
          </p>
        )}
      </div>
    </section>
  )
}
