import { PALETTE } from './layout'
import DeskRig from './props/DeskRig'
import WindowWall from './props/WindowWall'
import VinylWall from './props/VinylWall'
import Bookshelf from './props/Bookshelf'
import PersonalCorner from './props/PersonalCorner'

export default function Room() {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color={PALETTE.floor} roughness={0.9} />
      </mesh>
      <DeskRig />
      <WindowWall />
      <VinylWall />
      <Bookshelf />
      <PersonalCorner />
    </group>
  )
}
