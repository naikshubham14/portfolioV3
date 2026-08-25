import { ANCHORS, PALETTE } from '../layout'
import useOptionalTexture from '../useOptionalTexture'

export default function WindowWall() {
  const skyline = useOptionalTexture('/assets/media/window-skyline.jpg')
  const patent = useOptionalTexture('/assets/media/patent-frame.png')
  const [wx, wy, wz] = ANCHORS.window
  return (
    <group>
      {/* back wall with window opening faked by layering */}
      <mesh position={[0, 1.5, -1.66]} receiveShadow>
        <planeGeometry args={[7, 3]} />
        <meshStandardMaterial color={PALETTE.wall} />
      </mesh>
      {/* left wall */}
      <mesh position={[-2.5, 1.5, 0.8]} rotation-y={Math.PI / 2} receiveShadow>
        <planeGeometry args={[6, 3]} />
        <meshStandardMaterial color={PALETTE.wallSide} />
      </mesh>

      {/* window: glowing skyline plane + frame */}
      <group position={[wx, wy, wz + 0.01]}>
        <mesh>
          <planeGeometry args={[1.6, 1.1]} />
          <meshStandardMaterial
            color="#000000"
            emissive="#ffffff"
            emissiveIntensity={1.15}
            {...(skyline ? { emissiveMap: skyline } : { emissive: '#e8933f' })}
          />
        </mesh>
        {/* frame bars */}
        {[[-0.82, 0, 0.02, 0.05, 1.16], [0.82, 0, 0.02, 0.05, 1.16], [0, 0.57, 0.02, 1.7, 0.05], [0, -0.57, 0.02, 1.7, 0.05], [0, 0, 0.02, 0.04, 1.16]].map(([x, y, z, w, h], i) => (
          <mesh key={i} position={[x, y, z]}>
            <boxGeometry args={[w, h, 0.04]} />
            <meshStandardMaterial color={PALETTE.metal} />
          </mesh>
        ))}
      </group>

      {/* framed patent certificate */}
      <group position={[ANCHORS.patent[0], ANCHORS.patent[1], ANCHORS.patent[2] + 0.02]}>
        <mesh>
          <boxGeometry args={[0.32, 0.42, 0.02]} />
          <meshStandardMaterial color={PALETTE.desk} />
        </mesh>
        <mesh position={[0, 0, 0.015]}>
          <planeGeometry args={[0.26, 0.36]} />
          <meshStandardMaterial
            {...(patent
              ? { map: patent, color: '#ffffff', emissiveMap: patent, emissive: '#ffffff', emissiveIntensity: 0.18 }
              : { color: PALETTE.cream })}
          />
        </mesh>
      </group>

      {/* desk lamp (light source itself lives in WorkstationScene) */}
      <group position={ANCHORS.lamp}>
        <mesh position={[0, 0.18, 0]}>
          <cylinderGeometry args={[0.015, 0.05, 0.36]} />
          <meshStandardMaterial color={PALETTE.metal} />
        </mesh>
        <mesh position={[0, 0.42, 0.06]} rotation-x={0.5}>
          <coneGeometry args={[0.09, 0.12, 20, 1, true]} />
          <meshStandardMaterial color={PALETTE.accent} side={2} /* DoubleSide */
            emissive={PALETTE.lamp} emissiveIntensity={0.6} />
        </mesh>
      </group>
    </group>
  )
}
