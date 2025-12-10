import type { PredictionResult } from '../types'

interface SearchResultsProps {
  result: PredictionResult | null
  onConfirm: (location: string) => void
  onNavigate: (location: string) => void
}

export function SearchResults({ result, onConfirm, onNavigate }: SearchResultsProps) {
  if (!result) {
    return (
      <section className="glass-panel p-6 text-white/60">
        Ask "Where are my keys?" to generate predictions.
      </section>
    )
  }

  return (
    <section className="glass-panel p-6 space-y-4">
      <header>
        <p className="text-xs uppercase text-white/50">Prediction engine</p>
        <h2 className="text-2xl font-semibold capitalize">{result.item}</h2>
        <p className="text-white/60 text-sm">Updated {new Date(result.updatedAt).toLocaleTimeString()}</p>
      </header>

      <ul className="space-y-3">
        {result.predictions.map((prediction) => (
          <li key={prediction.location} className="rounded-2xl bg-white/5 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-lg font-semibold capitalize">{prediction.location}</p>
              <span className="text-accent font-semibold">
                {Math.round(prediction.probability * 100)}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-white/10">
              <div
                className="h-2 rounded-full bg-gradient-to-r from-secondary to-accent"
                style={{ width: `${Math.round(prediction.probability * 100)}%` }}
              />
            </div>
            <p className="text-sm text-white/60">{prediction.reason}</p>
            <div className="flex gap-2 text-sm">
              <button
                className="flex-1 rounded-2xl bg-secondary/80 py-2 font-semibold"
                onClick={() => onNavigate(prediction.location)}
              >
                Navigate
              </button>
              <button
                className="flex-1 rounded-2xl border border-white/20 py-2"
                onClick={() => onConfirm(prediction.location)}
              >
                Confirm
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
