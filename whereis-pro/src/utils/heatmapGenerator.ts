import h337 from 'heatmap.js'
import type { HeatmapPoint } from '../types'

export type HeatmapInstance = ReturnType<typeof h337.create>

export const createHeatmap = (container: HTMLDivElement) =>
  h337.create({
    container,
    radius: 40,
    maxOpacity: 0.8,
    minOpacity: 0.2,
    blur: 0.95,
    gradient: {
      0.2: '#0d9488',
      0.4: '#22d3ee',
      0.6: '#fbbf24',
      0.8: '#f97316',
      1: '#ef4444',
    },
  })

export const toHeatmapDataset = (
  container: HTMLDivElement,
  points: HeatmapPoint[],
) => {
  const rect = container.getBoundingClientRect()
  return {
    max: Math.max(...points.map((point) => point.value), 1),
    data: points.map((point) => ({
      x: Math.round(point.x * rect.width),
      y: Math.round(point.y * rect.height),
      value: point.value,
    })),
  }
}

export const updateHeatmap = (
  instance: HeatmapInstance,
  container: HTMLDivElement,
  points: HeatmapPoint[],
) => {
  if (!points.length) return
  const dataset = toHeatmapDataset(container, points)
  instance.setData(dataset)
}
