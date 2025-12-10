import { useEffect, useRef } from 'react'
import h337 from 'heatmap.js'
import type { HeatmapCell } from '@/types'

interface HeatmapProps {
  data: HeatmapCell[]
  title?: string
}

export const Heatmap = ({ data, title = 'Movement heatmap' }: HeatmapProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!containerRef.current) return
    const instance = h337.create({
      container: containerRef.current,
      radius: 40,
      maxOpacity: 0.8,
      minOpacity: 0,
      blur: 0.85,
    })

    instance.setData({
      max: 1,
      data: data.map((cell) => ({
        x: Math.round((cell.x / 100) * containerRef.current!.clientWidth),
        y: Math.round((cell.y / 100) * containerRef.current!.clientHeight),
        value: cell.intensity,
      })),
    })

    return () => {
      instance.setData({ max: 0, data: [] })
    }
  }, [data])

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">{title}</h3>
        <span className="text-xs uppercase text-secondary">{data.length} samples</span>
      </div>
      <div
        ref={containerRef}
        className="heatmap-canvas rounded-3xl bg-slate-900/70"
        style={{ height: 320 }}
      />
    </div>
  )
}
