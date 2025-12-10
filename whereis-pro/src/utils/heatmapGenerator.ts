import type { HeatmapCell, ItemLog } from '@/types'

const ROOM_COORDINATES: Record<
  string,
  { x: number; y: number; defaultIntensity: number }
> = {
  kitchen: { x: 20, y: 40, defaultIntensity: 0.3 },
  'living room': { x: 45, y: 55, defaultIntensity: 0.5 },
  bedroom: { x: 70, y: 30, defaultIntensity: 0.35 },
  balcony: { x: 85, y: 60, defaultIntensity: 0.65 },
  office: { x: 55, y: 25, defaultIntensity: 0.25 },
}

const toCell = (
  location: string,
  intensity: number,
  type: HeatmapCell['type'],
  item?: string,
): HeatmapCell => {
  const coords = ROOM_COORDINATES[location.toLowerCase()] ?? {
    x: Math.random() * 100,
    y: Math.random() * 100,
    defaultIntensity: 0.2,
  }

  return {
    id: `${location}-${type}`,
    location,
    x: coords.x,
    y: coords.y,
    intensity: Number(Math.min(1, intensity).toFixed(2)),
    type,
    item,
    lastUpdated: new Date().toISOString(),
  }
}

export const heatmapGenerator = {
  baseLayout(): HeatmapCell[] {
    return Object.entries(ROOM_COORDINATES).map(([location, coords]) =>
      toCell(location, coords.defaultIntensity, 'movement'),
    )
  },

  fromLogs(logs: ItemLog[]) {
    const grouped = logs.reduce<Record<string, { count: number; item?: string }>>(
      (acc, log) => {
        const key = log.location.toLowerCase()
        acc[key] = {
          count: (acc[key]?.count ?? 0) + 1,
          item: log.item,
        }
        return acc
      },
      {},
    )

    return Object.entries(grouped).map(([location, data]) =>
      toCell(location, Math.min(1, data.count / 5), 'item', data.item),
    )
  },
}
