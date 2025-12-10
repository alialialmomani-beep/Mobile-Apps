import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { PredictionResult, RoomDefinition } from '../types'

interface IndoorMapProps {
  rooms: RoomDefinition[]
  predictions: PredictionResult | null
  currentLocation?: string
}

const RoomMesh = ({ room, intensity }: { room: RoomDefinition; intensity: number }) => {
  const color = intensity > 0 ? `hsl(${(1 - intensity) * 35}, 85%, 55%)` : '#0f172a'
  return (
    <mesh position={[room.position[0], 0, room.position[1]]}>
      <boxGeometry args={[room.width, 0.2, room.height]} />
      <meshStandardMaterial color={color} opacity={0.9} transparent />
    </mesh>
  )
}

export function IndoorMap({ rooms, predictions, currentLocation }: IndoorMapProps) {
  const probabilities = predictions?.predictions.reduce<Record<string, number>>((acc, prediction) => {
    acc[prediction.location.toLowerCase()] = prediction.probability
    return acc
  }, {})

  return (
    <section className="glass-panel p-4 space-y-4">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase text-white/50">Indoor map</p>
          <h2 className="text-xl font-semibold">Spatial intelligence</h2>
        </div>
        {currentLocation && (
          <div className="text-right">
            <p className="text-xs text-white/50">You are here</p>
            <p className="font-semibold text-secondary capitalize">{currentLocation}</p>
          </div>
        )}
      </header>

      <div className="relative h-72 overflow-hidden rounded-3xl bg-black/40">
        <Canvas camera={{ position: [0, 5, 8], fov: 50 }}>
          <ambientLight intensity={0.8} />
          <directionalLight position={[5, 5, 5]} intensity={0.4} />
          {rooms.map((room) => (
            <RoomMesh
              key={room.id}
              room={room}
              intensity={probabilities?.[room.name.toLowerCase()] || 0}
            />
          ))}
          <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={0} maxPolarAngle={Math.PI / 2.5} />
        </Canvas>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {rooms.map((room) => (
          <div key={room.id} className="rounded-2xl bg-white/5 p-3">
            <p className="text-sm font-semibold capitalize">{room.name}</p>
            <p className="text-xs text-white/60">
              Probability {Math.round((probabilities?.[room.name.toLowerCase()] || 0) * 100)}%
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
