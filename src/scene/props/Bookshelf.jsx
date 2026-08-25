import { ANCHORS, PALETTE } from '../layout'
import { skills } from '../../data/content'

const SPINE_COLORS = ['#8e3f2c', '#c9873f', '#4a5e52', '#6e3b35', '#42293a', '#f0e6d4']

export default function Bookshelf() {
  const [bx, by, bz] = ANCHORS.bookshelf
  const categories = Object.keys(skills)
  return (
    <group position={[bx, by, bz]} rotation-y={Math.PI / 2}>
      {categories.map((cat, row) => (
        <group key={cat} position={[0, -row * 0.34, 0]}>
          {/* shelf plank */}
          <mesh position={[0, -0.14, 0]} castShadow>
            <boxGeometry args={[0.9, 0.025, 0.22]} />
            <meshStandardMaterial color={PALETTE.desk} />
          </mesh>
          {/* one spine per skill, deterministic pseudo-random heights */}
          {skills[cat].slice(0, 10).map((skill, i) => (
            <mesh key={skill} position={[-0.4 + i * 0.085, 0, 0]} castShadow>
              <boxGeometry args={[0.055, 0.22 + ((i * 7) % 4) * 0.02, 0.16]} />
              <meshStandardMaterial
                color={SPINE_COLORS[(i + row) % SPINE_COLORS.length]}
                roughness={0.7}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}
