import { useEffect, useMemo, useRef, useState } from 'react'
import type { HeatmapPoint } from '../types'
import { createHeatmap, updateHeatmap } from '../utils/heatmapGenerator'

interface HeatmapProps {
  data: HeatmapPoint[]
}

const layers: HeatmapPoint['layer'][] = ['movement', 'items', 'probability']

export function Heatmap({ data }: HeatmapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [layer, setLayer] = useState<HeatmapPoint['layer']>('movement')
  const heatmapRef = useRef<ReturnType<typeof createHeatmap> | null>(null)

  const filteredPoints = useMemo(
    () => data.filter((point) => point.layer === layer),
    [data, layer],
  )

  useEffect(() => {
    if (!containerRef.current) return
    heatmapRef.current = createHeatmap(containerRef.current)
    return () => {
      heatmapRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!containerRef.current || !heatmapRef.current) return
    updateHeatmap(heatmapRef.current, containerRef.current, filteredPoints)
  }, [filteredPoints])

  const summary = useMemo(() => {
    if (!filteredPoints.length) return 0
    const total = filteredPoints.reduce((sum, point) => sum + point.value, 0)
    return Math.round(total / filteredPoints.length)
  }, [filteredPoints])

  return (
    <section className="glass-panel p-6 space-y-4">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase text-white/50">Heatmaps</p>
          <h2 className="text-2xl font-semibold">Spatial analytics</h2>
        </div>
        <div className="flex gap-2">
          {layers.map((option) => (
            <button
              key={option}
              onClick={() => setLayer(option)}
              className={`rounded-full px-4 py-1 capitalize ${
                option === layer ? 'bg-accent text-black' : 'bg-white/10 text-white/70'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </header>

      <div ref={containerRef} className="relative h-64 overflow-hidden rounded-3xl bg-black/40">
        {!filteredPoints.length && (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-white/50">
            No data for this layer.
          </p>
        )}
      </div>

      <div className="flex items-center justify-between text-sm">
        <p className="text-white/70">
          Avg intensity <span className="text-white font-semibold">{summary}%</span>
        </p>
        <p className="text-white/50">Points: {filteredPoints.length}</p>
      </div>
    </section>
  )
}
