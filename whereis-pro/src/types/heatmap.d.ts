declare module 'heatmap.js' {
  interface HeatmapPoint {
    x: number
    y: number
    value: number
  }

  interface HeatmapInstance {
    setData(config: { max: number; data: HeatmapPoint[] }): void
  }

  interface HeatmapConfig {
    container: HTMLElement
    radius?: number
    maxOpacity?: number
    minOpacity?: number
    blur?: number
  }

  const h337: {
    create: (config: HeatmapConfig) => HeatmapInstance
  }

  export default h337
}
