import { useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { HeatmapCell, Prediction } from '@/types'

const rooms = [
  { name: 'living room', position: [0, 0, 0], size: [4, 0.2, 4] },
  { name: 'kitchen', position: [-3, 0, 0], size: [2, 0.2, 3] },
  { name: 'bedroom', position: [3, 0, 0], size: [3, 0.2, 3] },
  { name: 'balcony', position: [3, 0, -3], size: [2, 0.2, 2] },
]

const Room = ({
  position,
  size,
  color,
}: {
  position: [number, number, number]
  size: [number, number, number]
  color: string
}) => (
  <mesh position={position}>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} opacity={0.9} transparent />
  </mesh>
)

interface IndoorMapProps {
  predictions: Prediction[]
  heatmap: HeatmapCell[]
}

export const IndoorMap = ({ predictions, heatmap }: IndoorMapProps) => {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  if (!mounted) {
    return (
      <div className="grid h-64 place-items-center rounded-3xl bg-slate-900/60 text-sm text-white/60">
        Loading indoor map...
      </div>
    )
  }

  const getProbability = (name: string) =>
    predictions.find(
      (prediction) => prediction.location.toLowerCase() === name.toLowerCase(),
    )?.probability ?? 0.1

  return (
    <div className="h-72 w-full rounded-3xl bg-slate-950/70">
      <Canvas camera={{ position: [5, 5, 10], fov: 35 }}>
        <ambientLight intensity={0.4} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        {rooms.map((room) => {
          const probability = getProbability(room.name)
          const color =
            probability > 0.6 ? '#ef4444' : probability > 0.3 ? '#fbbf24' : '#0ea5e9'
          return (
            <Room
              key={room.name}
              position={room.position as [number, number, number]}
              size={room.size as [number, number, number]}
              color={color}
            />
          )
        })}
        {heatmap.map((cell) => (
          <mesh
            key={cell.id}
            position={[
              (cell.x / 100) * 8 - 4,
              cell.intensity,
              (cell.y / 100) * 8 - 4,
            ]}
          >
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshStandardMaterial color={cell.type === 'movement' ? '#0d9488' : '#f59e0b'} />
          </mesh>
        ))}
        <mesh position={[0, -0.1, 0]}>
          <boxGeometry args={[12, 0.05, 12]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <OrbitControls enablePan={false} minDistance={5} maxDistance={15} />
      </Canvas>
    </div>
  )
}
