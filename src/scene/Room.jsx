import { PALETTE } from './layout'

export default function Room() {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial color={PALETTE.floor} />
      </mesh>
      <mesh position={[0, 0.9, -0.4]} castShadow>
        <boxGeometry args={[1.6, 0.3, 0.4]} />
        <meshStandardMaterial color={PALETTE.desk} />
      </mesh>
    </group>
  )
}
