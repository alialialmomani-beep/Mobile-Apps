import { useState } from 'react'

interface ARNavigationProps {
  targetLocation?: string
}

export function ARNavigation({ targetLocation }: ARNavigationProps) {
  const [status, setStatus] = useState('Idle')

  type XRSessionLike = {
    addEventListener: (type: string, listener: EventListenerOrEventListenerObject) => void
    end: () => Promise<void>
  }

  type XRSystemLike = {
    requestSession: (mode: string, options?: Record<string, unknown>) => Promise<XRSessionLike>
  }

  const startAR = async () => {
    const xr = (navigator as Navigator & { xr?: XRSystemLike }).xr
    if (!xr) {
      setStatus('WebXR not supported on this device')
      return
    }

    try {
      const session = await xr.requestSession('immersive-ar', {
        requiredFeatures: ['hit-test'],
      })
      setStatus(`AR session started for ${targetLocation ?? 'destination'}`)
      session.addEventListener('end', () => setStatus('AR session ended'))
    } catch (error) {
      setStatus(`AR error: ${(error as Error).message}`)
    }
  }

  return (
    <section className="glass-panel p-6 space-y-4">
      <header>
        <p className="text-xs uppercase text-white/50">AR navigation</p>
        <h2 className="text-2xl font-semibold">Guided recovery</h2>
      </header>
      <p className="text-sm text-white/70">
        Use augmented reality arrows to reach {targetLocation ?? 'your predicted location'}. The
        camera overlay will highlight waypoints and show distance cues.
      </p>
      <button
        onClick={startAR}
        className="w-full rounded-2xl bg-accent py-3 text-black font-semibold"
      >
        Launch AR Guide
      </button>
      <p className="text-sm text-white/50">{status}</p>
    </section>
  )
}
