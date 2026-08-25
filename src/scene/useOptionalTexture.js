import { useEffect, useState } from 'react'
import * as THREE from 'three'

// Loads a texture if the file exists; returns null otherwise so callers can
// fall back to a flat color. Lets generated media drop into /public later.
export default function useOptionalTexture(url) {
  const [tex, setTex] = useState(null)
  useEffect(() => {
    let live = true
    new THREE.TextureLoader().load(
      url,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace
        if (live) setTex(t)
        else t.dispose()
      },
      undefined,
      () => {}, // missing file → keep fallback color
    )
    return () => { live = false }
  }, [url])
  return tex
}
