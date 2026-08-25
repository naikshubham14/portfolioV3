import { Gltf, Sparkles } from '@react-three/drei'
import { ANCHORS, PALETTE } from '../layout'
import { MODELS } from '../models'
import useOptionalTexture from '../useOptionalTexture'

// Renders a curated GLB when registered in models.js, else the blockout children.
function Prop({ name, children, ...props }) {
  if (!MODELS[name]) return <group {...props}>{children}</group>
  return <Gltf src={MODELS[name]} castShadow receiveShadow {...props} />
}

function Screen({ url, size, emissiveColor = PALETTE.screen, intensity = 0.55 }) {
  const tex = useOptionalTexture(url)
  return (
    <mesh>
      <planeGeometry args={size} />
      <meshStandardMaterial
        color="#000000"
        emissive="#ffffff"
        // kept below the bloom threshold (0.85) so screen content stays readable
        emissiveIntensity={intensity}
        {...(tex ? { emissiveMap: tex } : { emissive: emissiveColor })}
      />
    </mesh>
  )
}

export default function DeskRig() {
  const [mx, my, mz] = ANCHORS.monitor
  return (
    <group>
      {/* desk top + legs */}
      <mesh position={[0, 0.76, -0.25]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 0.05, 0.85]} />
        <meshStandardMaterial color={PALETTE.desk} roughness={0.6} />
      </mesh>
      {[-1.6, 1.6].map((x) => (
        <mesh key={x} position={[x, 0.38, -0.25]} castShadow>
          <boxGeometry args={[0.06, 0.76, 0.7]} />
          <meshStandardMaterial color={PALETTE.deskLeg} />
        </mesh>
      ))}

      {/* ultrawide monitor on arm */}
      <group position={[mx, my, mz]}>
        <mesh castShadow>
          <boxGeometry args={[1.15, 0.42, 0.035]} />
          <meshStandardMaterial color={PALETTE.metal} roughness={0.35} />
        </mesh>
        <group position={[0, 0, 0.02]}>
          <Screen url="/assets/media/screen-monitor.png" size={[1.08, 0.36]} />
        </group>
        <mesh position={[0, -0.3, -0.05]}>
          <cylinderGeometry args={[0.02, 0.02, 0.3]} />
          <meshStandardMaterial color={PALETTE.metal} />
        </mesh>
      </group>

      {/* laptop, lid angled toward the sunset */}
      <group position={ANCHORS.laptop} rotation-y={-0.5}>
        <mesh position={[0, -0.06, 0.09]}>
          <boxGeometry args={[0.34, 0.012, 0.23]} />
          <meshStandardMaterial color={PALETTE.plastic} roughness={0.4} />
        </mesh>
        <group position={[0, 0.04, -0.02]} rotation-x={-0.35}>
          <mesh>
            <boxGeometry args={[0.34, 0.22, 0.008]} />
            <meshStandardMaterial color={PALETTE.plastic} />
          </mesh>
          <group position={[0, 0, 0.006]}>
            <Screen url="/assets/media/screen-laptop.png" size={[0.31, 0.19]} intensity={0.7} />
          </group>
        </group>
      </group>

      {/* keyboard + deck mat */}
      <Prop name="keyboard" position={[0, 0.79, 0.02]}>
        <mesh>
          <boxGeometry args={[0.42, 0.02, 0.15]} />
          <meshStandardMaterial color={PALETTE.plastic} roughness={0.5} />
        </mesh>
      </Prop>
      {/* mouse */}
      <mesh position={[0.32, 0.79, 0.05]} scale={[1, 0.5, 1.5]}>
        <sphereGeometry args={[0.035]} />
        <meshStandardMaterial color={PALETTE.accent} roughness={0.45} />
      </mesh>

      {/* tabletop mic on arm */}
      <group position={[0.62, 0.79, -0.5]}>
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.24]} />
          <meshStandardMaterial color={PALETTE.metal} />
        </mesh>
        <mesh position={[0, 0.27, 0]} rotation-z={0.3}>
          <capsuleGeometry args={[0.035, 0.06]} />
          <meshStandardMaterial color={PALETTE.metal} roughness={0.3} />
        </mesh>
      </group>

      {/* headphones on stand */}
      <group position={[-0.55, 0.79, -0.5]}>
        <mesh position={[0, 0.13, 0]}>
          <cylinderGeometry args={[0.012, 0.02, 0.26]} />
          <meshStandardMaterial color={PALETTE.metal} />
        </mesh>
        <mesh position={[0, 0.27, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.075, 0.012, 8, 24, Math.PI]} />
          <meshStandardMaterial color={PALETTE.plastic} />
        </mesh>
        {[-0.075, 0.075].map((x) => (
          <mesh key={x} position={[x, 0.24, 0]}>
            <sphereGeometry args={[0.032]} />
            <meshStandardMaterial color={PALETTE.accent} roughness={0.5} />
          </mesh>
        ))}
      </group>

      {/* coffee mug + steam */}
      <group position={[0.95, 0.79, 0.05]}>
        <mesh position={[0, 0.045, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.035, 0.09]} />
          <meshStandardMaterial color={PALETTE.cream} roughness={0.7} />
        </mesh>
        <Sparkles count={6} position={[0, 0.2, 0]} scale={[0.06, 0.2, 0.06]}
          size={1.6} speed={0.35} color="#ffcf7e" opacity={0.5} />
      </group>
    </group>
  )
}
