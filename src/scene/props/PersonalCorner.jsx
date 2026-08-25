import { ANCHORS, PALETTE } from '../layout'
import useOptionalTexture from '../useOptionalTexture'

export default function PersonalCorner() {
  const dog = useOptionalTexture('/assets/media/dog.jpg')
  const [px, , pz] = ANCHORS.personal
  return (
    <group position={[px, 0.785, pz]}>
      {/* dog photo frame */}
      <group position={[0, 0.09, 0]} rotation-y={0.4}>
        <mesh castShadow>
          <boxGeometry args={[0.16, 0.13, 0.012]} />
          <meshStandardMaterial color={PALETTE.desk} />
        </mesh>
        <mesh position={[0, 0, 0.008]}>
          <planeGeometry args={[0.13, 0.1]} />
          <meshStandardMaterial
            {...(dog
              ? { map: dog, color: '#ffffff', emissiveMap: dog, emissive: '#ffffff', emissiveIntensity: 0.18 }
              : { color: '#c9873f' })}
          />
        </mesh>
      </group>

      {/* succulent */}
      <group position={[-0.25, 0, 0.05]}>
        <mesh position={[0, 0.035, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.035, 0.07]} />
          <meshStandardMaterial color={PALETTE.accent} roughness={0.8} />
        </mesh>
        {[[0, 0], [0.025, 0.9], [-0.025, -0.9]].map(([x, ry], i) => (
          <mesh key={i} position={[x, 0.11, 0]} rotation-y={ry}>
            <coneGeometry args={[0.02, 0.09, 6]} />
            <meshStandardMaterial color="#4a5e52" roughness={0.7} />
          </mesh>
        ))}
      </group>

      {/* game console + controller sticks */}
      <group position={[0.28, 0, -0.05]}>
        <mesh position={[0, 0.02, 0]} castShadow>
          <boxGeometry args={[0.26, 0.035, 0.16]} />
          <meshStandardMaterial color={PALETTE.plastic} roughness={0.35} />
        </mesh>
        {[[-0.09, '#4a3d68'], [0.09, PALETTE.accent]].map(([x, c]) => (
          <mesh key={c} position={[x, 0.045, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.02]} />
            <meshStandardMaterial color={c} />
          </mesh>
        ))}
      </group>

      {/* figurines */}
      {[[-0.08, 0.035, '#c9873f'], [0, 0.05, '#f0e6d4'], [0.08, 0.03, '#8e3f2c']].map(([x, h, c]) => (
        <mesh key={c} position={[x, h, 0.16]} castShadow>
          <capsuleGeometry args={[0.018, h]} />
          <meshStandardMaterial color={c} roughness={0.6} />
        </mesh>
      ))}
    </group>
  )
}
