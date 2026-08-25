import { useLayoutEffect, useMemo, useRef } from 'react'
import { Matrix4 } from 'three'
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

// Grid of individual dark keycaps as one instancedMesh, plus a couple of
// orange accent keys layered on top (esc + one right-side key).
function KeycapGrid({ rows, cols, width, depth, capSize = 0.018, capHeight = 0.008, y = 0.012, accentIndices = [] }) {
  const ref = useRef()
  const count = rows * cols
  const stepX = width / cols
  const stepZ = depth / rows

  useLayoutEffect(() => {
    const m = new Matrix4()
    let i = 0
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = -width / 2 + stepX * (c + 0.5)
        const z = -depth / 2 + stepZ * (r + 0.5)
        m.makeTranslation(x, y, z)
        ref.current.setMatrixAt(i, m)
        i++
      }
    }
    ref.current.instanceMatrix.needsUpdate = true
  }, [rows, cols, width, depth, stepX, stepZ, y])

  const accentPositions = useMemo(
    () =>
      accentIndices.map((idx) => {
        const r = Math.floor(idx / cols)
        const c = idx % cols
        return [-width / 2 + stepX * (c + 0.5), y + 0.001, -depth / 2 + stepZ * (r + 0.5)]
      }),
    [accentIndices, cols, stepX, stepZ, width, depth, y]
  )

  return (
    <group>
      <instancedMesh ref={ref} args={[null, null, count]} castShadow>
        <boxGeometry args={[capSize, capHeight, capSize]} />
        <meshStandardMaterial color={PALETTE.plasticDark} roughness={0.65} metalness={0.15} />
      </instancedMesh>
      {accentPositions.map((p, i) => (
        <mesh key={i} position={p} castShadow>
          <boxGeometry args={[capSize, capHeight, capSize]} />
          <meshStandardMaterial color={PALETTE.orange} roughness={0.5} metalness={0.1} />
        </mesh>
      ))}
    </group>
  )
}

// Horizontal stack of technical books, warm spines facing the camera.
function BookStack({ position, rotationY = 0 }) {
  const specs = [
    { w: 0.16, h: 0.03, d: 0.225, color: '#8e3f2c', rot: 0.02 },
    { w: 0.155, h: 0.026, d: 0.215, color: '#c9873f', rot: -0.03 },
    { w: 0.148, h: 0.022, d: 0.2, color: '#6e3b35', rot: 0.05 },
  ]
  let y = 0
  return (
    <group position={position} rotation-y={rotationY}>
      {specs.map((s, i) => {
        const py = y + s.h / 2
        y += s.h + 0.002
        return (
          <mesh key={i} position={[0, py, 0]} rotation-y={s.rot} castShadow>
            <boxGeometry args={[s.w, s.h, s.d]} />
            <meshStandardMaterial color={s.color} roughness={0.55} />
          </mesh>
        )
      })}
    </group>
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

      {/* deskmat under keyboard + mouse */}
      <mesh position={[0.15, 0.786, 0.03]}>
        <boxGeometry args={[0.9, 0.008, 0.4]} />
        <meshStandardMaterial color={PALETTE.plasticDark} roughness={0.75} />
      </mesh>

      {/* monitor: thin dark bezel, slim center stand, flat foot */}
      <group position={[mx, my, mz]}>
        <mesh castShadow>
          <boxGeometry args={[1.15, 0.42, 0.03]} />
          <meshStandardMaterial color={PALETTE.plasticDark} roughness={0.7} metalness={0.2} />
        </mesh>
        <group position={[0, 0, 0.02]}>
          <Screen url="/assets/media/screen-monitor.png" size={[1.08, 0.36]} />
        </group>
        {/* slim neck */}
        <mesh position={[0, -0.3, -0.03]} castShadow>
          <boxGeometry args={[0.035, 0.28, 0.02]} />
          <meshStandardMaterial color={PALETTE.plasticDark} roughness={0.6} metalness={0.2} />
        </mesh>
        {/* flat foot */}
        <mesh position={[0, -0.44, 0.03]} castShadow>
          <boxGeometry args={[0.24, 0.015, 0.16]} />
          <meshStandardMaterial color={PALETTE.plasticDark} roughness={0.6} metalness={0.2} />
        </mesh>
      </group>

      {/* laptop, lid angled toward the sunset */}
      <group position={ANCHORS.laptop} rotation-y={-0.5}>
        <group position={[0, -0.06, 0.09]}>
          <mesh castShadow>
            <boxGeometry args={[0.34, 0.012, 0.23]} />
            <meshStandardMaterial color={PALETTE.plasticDark} roughness={0.6} />
          </mesh>
          {/* keycap grid on the deck */}
          <KeycapGrid
            rows={5}
            cols={12}
            width={0.27}
            depth={0.15}
            capSize={0.017}
            capHeight={0.006}
            y={0.01}
          />
        </group>
        <group position={[0, 0.04, -0.02]} rotation-x={-0.35}>
          <mesh>
            <boxGeometry args={[0.34, 0.22, 0.008]} />
            <meshStandardMaterial color={PALETTE.plasticDark} roughness={0.6} />
          </mesh>
          <group position={[0, 0, 0.006]}>
            <Screen url="/assets/media/screen-laptop.png" size={[0.31, 0.19]} intensity={0.7} />
          </group>
        </group>
      </group>

      {/* keyboard: low-profile case + individual keycaps, wedge tilt */}
      <Prop name="keyboard" position={[0, 0.79, 0.02]}>
        <group rotation-x={-0.04}>
          <mesh castShadow>
            <boxGeometry args={[0.44, 0.016, 0.17]} />
            <meshStandardMaterial color={PALETTE.plasticDark} roughness={0.7} />
          </mesh>
          <KeycapGrid
            rows={4}
            cols={15}
            width={0.4}
            depth={0.15}
            y={0.012}
            accentIndices={[0, 14]}
          />
        </group>
      </Prop>

      {/* mouse */}
      <mesh position={[0.32, 0.792, 0.05]} scale={[1, 0.5, 1.5]} castShadow>
        <sphereGeometry args={[0.035]} />
        <meshStandardMaterial color={PALETTE.plasticDark} roughness={0.5} />
      </mesh>

      {/* Blue-Yeti-style mic, standing on the desk */}
      <group position={[0.62, 0.79, -0.5]}>
        {/* round weighted base */}
        <mesh position={[0, 0.008, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.06, 0.016, 24]} />
          <meshStandardMaterial color={PALETTE.plasticDark} roughness={0.5} metalness={0.4} />
        </mesh>
        {/* U-shaped side yoke */}
        {[-0.045, 0.045].map((x) => (
          <mesh key={x} position={[x, 0.09, 0]} castShadow>
            <boxGeometry args={[0.012, 0.15, 0.022]} />
            <meshStandardMaterial color={PALETTE.plasticDark} roughness={0.5} metalness={0.4} />
          </mesh>
        ))}
        {/* cylindrical body */}
        <mesh position={[0, 0.12, 0]} castShadow>
          <cylinderGeometry args={[0.028, 0.03, 0.11, 16]} />
          <meshStandardMaterial color={PALETTE.plasticDark} roughness={0.5} metalness={0.4} />
        </mesh>
        {/* rounded capsule head */}
        <mesh position={[0, 0.2, 0]} castShadow>
          <capsuleGeometry args={[0.033, 0.055, 4, 12]} />
          <meshStandardMaterial color={PALETTE.plasticDark} roughness={0.45} metalness={0.4} />
        </mesh>
      </group>

      {/* headphones on stand, matte dark */}
      <group position={[-0.55, 0.79, -0.5]}>
        <mesh position={[0, 0.13, 0]}>
          <cylinderGeometry args={[0.012, 0.02, 0.26]} />
          <meshStandardMaterial color={PALETTE.plasticDark} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.27, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.075, 0.012, 8, 24, Math.PI]} />
          <meshStandardMaterial color={PALETTE.plasticDark} roughness={0.6} />
        </mesh>
        {[-0.075, 0.075].map((x) => (
          <mesh key={x} position={[x, 0.24, 0]}>
            <sphereGeometry args={[0.032]} />
            <meshStandardMaterial color={PALETTE.plasticDark} roughness={0.7} />
          </mesh>
        ))}
      </group>

      {/* book stack: warm spines facing the camera */}
      <BookStack position={[1.18, 0.785, -0.08]} rotationY={0.06} />

      {/* coffee mug + steam */}
      <group position={[0.95, 0.79, 0.28]}>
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
