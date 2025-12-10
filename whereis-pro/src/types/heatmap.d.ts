declare module 'heatmap.js' {
  interface HeatmapPointInput {
    x: number
    y: number
    value: number
  }

  interface HeatmapData {
    max?: number
    min?: number
    data: HeatmapPointInput[]
  }

  interface HeatmapConfiguration<T extends HTMLElement = HTMLDivElement> {
    container: T
    radius?: number
    maxOpacity?: number
    minOpacity?: number
    blur?: number
    backgroundColor?: string
    gradient?: Record<string, string>
  }

  interface HeatmapInstance<T extends HTMLElement = HTMLDivElement> {
    setData: (data: HeatmapData) => void
    addData: (point: HeatmapPointInput) => void
    repaint: () => void
  }

  interface HeatmapFactory {
    create: <T extends HTMLElement = HTMLDivElement>(config: HeatmapConfiguration<T>) => HeatmapInstance<T>
  }

  const h337: HeatmapFactory
  export default h337
}
