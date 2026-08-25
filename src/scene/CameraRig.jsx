import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { samplePath, CHAPTER_COUNT } from '../data/cameraPath'
import { scrollState, prefersReducedMotion } from './scrollState'

const pose = { position: new THREE.Vector3(), target: new THREE.Vector3() }

export default function CameraRig() {
  const smoothed = useRef(0)

  useFrame((state, dt) => {
    if (prefersReducedMotion) {
      // cut between chapters instead of flying
      smoothed.current =
        Math.round(scrollState.progress * (CHAPTER_COUNT - 1)) / (CHAPTER_COUNT - 1)
    } else {
      smoothed.current = THREE.MathUtils.damp(smoothed.current, scrollState.progress, 2.5, dt)
    }
    samplePath(smoothed.current, pose)
    // mouse parallax, fading out as we dock into the monitor
    const parallax = 0.12 * (1 - smoothed.current)
    state.camera.position.copy(pose.position)
    state.camera.position.x += state.pointer.x * parallax
    state.camera.position.y += state.pointer.y * parallax * 0.5
    state.camera.lookAt(pose.target)
  })

  return null
}
