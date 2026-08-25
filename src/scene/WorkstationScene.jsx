import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { useProgress, Preload, Environment } from '@react-three/drei'
import CameraRig from './CameraRig'
import Effects from './Effects'
import Room from './Room'
import { ANCHORS, PALETTE } from './layout'

// ponytail: snapshot at load; resize listener if rotation/resize re-tiering ever matters
const isMobile = typeof window !== 'undefined' && window.innerWidth < 768

function LoaderOverlay() {
  const { active, progress } = useProgress()
  if (!active) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171226]">
      <p className="font-mono-term text-sm text-[var(--amber)]">
        powering on the workstation… {Math.round(progress)}%
      </p>
    </div>
  )
}

export default function WorkstationScene() {
  return (
    <>
      <LoaderOverlay />
      <div className="fixed inset-0 z-0">
        <Canvas
          shadows
          dpr={isMobile ? [1, 1.5] : [1, 2]}
          camera={{ fov: 42, near: 0.05, far: 30, position: [2.6, 1.75, 2.9] }}
        >
          {/* dusk ambience */}
          <ambientLight color="#3a2a52" intensity={0.5} />
          {/* sunset key light through the window */}
          <directionalLight
            color={PALETTE.sun}
            intensity={3}
            position={[3.5, 2.4, -4.5]}
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          {/* warm desk lamp */}
          <pointLight color={PALETTE.lamp} intensity={2.2} distance={3.2} decay={2}
            position={[ANCHORS.lamp[0], ANCHORS.lamp[1] + 0.45, ANCHORS.lamp[2]]} />
          {/* cool monitor spill */}
          <pointLight color={PALETTE.monitorGlow} intensity={1.4} distance={2.2} decay={2}
            position={[ANCHORS.monitor[0], ANCHORS.monitor[1], ANCHORS.monitor[2] + 0.35]} />
          <Suspense fallback={null}>
            <Room />
            {/* ponytail: CDN preset; swap to a local .hdr file before launch if offline-robustness matters */}
            <Environment preset="sunset" background={false} environmentIntensity={0.4} />
          </Suspense>
          <CameraRig />
          <Effects lite={isMobile} />
          {/* compile all shaders/upload textures during the loader, not mid-scroll */}
          <Preload all />
        </Canvas>
      </div>
    </>
  )
}
