import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useCursor } from '@react-three/drei'
import * as THREE from 'three'
import { ANCHORS, PALETTE } from '../layout'
import { projects } from '../../data/content'
import useOptionalTexture from '../useOptionalTexture'

const SLEEVE = 0.34
const FALLBACKS = ['#8e3f2c', '#c9873f', '#4a5e52', '#42293a']

// eslint-disable-next-line react-refresh/only-export-components -- slugOf is reused by the Task 6 hover interaction
export function slugOf(p) {
  return p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
}

function Sleeve({ project, index }) {
  const tex = useOptionalTexture(`/assets/media/vinyl-${slugOf(project)}.png`)
  const ref = useRef()
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)

  useFrame((_, dt) => {
    // sleeve slides off the wall toward the camera on hover
    ref.current.position.z = THREE.MathUtils.damp(
      ref.current.position.z, hovered ? 0.16 : 0, 6, dt)
  })

  return (
    <mesh
      ref={ref}
      position={[0, -index * (SLEEVE + 0.12), 0]}
      onPointerOver={(e) => { e.stopPropagation(); setHovered(true) }}
      onPointerOut={() => setHovered(false)}
      onClick={() => window.open(project.live, '_blank', 'noopener')}
    >
      <boxGeometry args={[SLEEVE, SLEEVE, 0.015]} />
      {/* printed-art materials need color:white with the map (r3f leaves the base
          color black otherwise) + a low self-lit pass so art reads under the sun */}
      <meshStandardMaterial
        roughness={0.55}
        {...(tex
          ? {
              map: tex, color: '#ffffff',
              emissiveMap: tex, emissive: '#ffffff',
              emissiveIntensity: hovered ? 0.5 : 0.22,
            }
          : {
              color: FALLBACKS[index % FALLBACKS.length],
              emissive: hovered ? '#ffb45e' : '#000000',
              emissiveIntensity: hovered ? 0.15 : 0,
            })}
      />
    </mesh>
  )
}

export default function VinylWall() {
  const poster = useOptionalTexture('/assets/media/poster-1.png')
  const [vx, vy, vz] = ANCHORS.vinyls
  return (
    <group position={[vx, vy, vz]} rotation-y={Math.PI / 2}>
      {/* poster above the column of sleeves */}
      <mesh position={[0.65, 0.15, 0]}>
        <planeGeometry args={[0.5, 0.7]} />
        <meshStandardMaterial
          {...(poster
            ? { map: poster, color: '#ffffff', emissiveMap: poster, emissive: '#ffffff', emissiveIntensity: 0.2 }
            : { color: PALETTE.accent })}
        />
      </mesh>
      <group position={[0, 0.35, 0]}>
        {projects.map((p, i) => (
          <Sleeve key={p.name} project={p} index={i} />
        ))}
      </group>
    </group>
  )
}
