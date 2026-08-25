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
  return (
    <mesh position={[0, -index * (SLEEVE + 0.12), 0]}>
      <boxGeometry args={[SLEEVE, SLEEVE, 0.015]} />
      <meshStandardMaterial
        roughness={0.55}
        {...(tex ? { map: tex } : { color: FALLBACKS[index % FALLBACKS.length] })}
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
        <meshStandardMaterial {...(poster ? { map: poster } : { color: PALETTE.accent })} />
      </mesh>
      <group position={[0, 0.35, 0]}>
        {projects.map((p, i) => (
          <Sleeve key={p.name} project={p} index={i} />
        ))}
      </group>
    </group>
  )
}
