import { useEffect, useState } from 'react'
import type { NavigationInstruction, Prediction } from '@/types'

interface ARNavigationProps {
  target?: Prediction
}

const baseInstructions: NavigationInstruction[] = [
  { step: 'Align', distanceMeters: 1, action: 'Center phone and scan room' },
  { step: 'Walk', distanceMeters: 5, action: 'Move toward highlighted room' },
  { step: 'Locate', distanceMeters: 1, action: 'Look for glowing marker' },
]

export const ARNavigation = ({ target }: ARNavigationProps) => {
  const [supported, setSupported] = useState(false)
  const [active, setActive] = useState(false)

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.xr) return
    navigator.xr.isSessionSupported('immersive-ar').then(setSupported)
  }, [])

  const handleStart = async () => {
    if (!supported || !navigator.xr) return
    try {
      await navigator.xr.requestSession('immersive-ar', {
        requiredFeatures: ['hit-test'],
      })
      setActive(true)
    } catch (error) {
      console.error('Unable to start XR session', error)
    }
  }

  return (
    <section className="rounded-3xl border border-white/10 bg-slate-900/70 p-4 text-white">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase text-secondary">AR navigation</p>
          <h3 className="text-xl font-semibold">
            {target ? `Guide to ${target.location}` : 'Align your camera'}
          </h3>
        </div>
        <span className="text-xs text-slate-400">
          {supported ? 'Supported' : 'Requires WebXR'}
        </span>
      </div>
      <p className="mt-3 text-sm text-slate-300">
        {target
          ? `Follow AR arrows to reach ${target.location} with ${(target.probability * 100).toFixed(0)}% confidence.`
          : 'Select an item to unlock guided arrows and haptic nudges.'}
      </p>
      <div className="mt-3 grid gap-2 text-sm">
        {baseInstructions.map((instruction) => (
          <div
            key={instruction.step}
            className="rounded-2xl border border-white/5 bg-slate-800/50 px-3 py-2"
          >
            <p className="font-semibold">{instruction.step}</p>
            <p className="text-slate-400">
              {instruction.action} • {instruction.distanceMeters}m
            </p>
          </div>
        ))}
      </div>
      <button
        disabled={!supported}
        onClick={handleStart}
        className="mt-4 w-full rounded-2xl bg-secondary py-2 font-semibold text-white disabled:opacity-40"
      >
        {active ? 'Session Active' : 'Launch AR session'}
      </button>
    </section>
  )
}
