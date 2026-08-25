import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing'

// ponytail: DoF omitted — focus management costs more than it adds at this scale.
// EffectComposer chokes on falsy children, so lite gets its own composition.
export default function Effects({ lite = false }) {
  if (lite) {
    return (
      <EffectComposer>
        <Bloom mipmapBlur intensity={0.55} luminanceThreshold={0.85} />
        <Vignette darkness={0.85} offset={0.25} />
      </EffectComposer>
    )
  }
  return (
    <EffectComposer>
      <Bloom mipmapBlur intensity={0.55} luminanceThreshold={0.85} />
      <Noise premultiply opacity={0.25} />
      <Vignette darkness={0.85} offset={0.25} />
    </EffectComposer>
  )
}
