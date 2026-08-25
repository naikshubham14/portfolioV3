import * as THREE from 'three'
import { ANCHORS } from '../scene/layout'

// Chapter keyframes. Tune pos values freely — the test only asserts the curve
// passes through whatever is defined here.
export const CHAPTERS = [
  { id: 'hero',       pos: [2.6, 1.75, 2.9],   look: [0, 1.1, -0.4] },
  { id: 'about',      pos: [-0.35, 1.15, 0.75], look: ANCHORS.personal },
  { id: 'experience', pos: [0.55, 1.05, 0.5],   look: ANCHORS.laptop },
  { id: 'patent',     pos: [1.15, 1.5, -0.3],   look: ANCHORS.patent },
  { id: 'projects',   pos: [-1.35, 1.55, 0.75], look: ANCHORS.vinyls },
  { id: 'skills',     pos: [-1.3, 1.25, 1.9],   look: ANCHORS.bookshelf },
  { id: 'finale',     pos: [0, 1.2, 0.22],      look: ANCHORS.monitor },
]

export const CHAPTER_COUNT = CHAPTERS.length

const posCurve = new THREE.CatmullRomCurve3(
  CHAPTERS.map((c) => new THREE.Vector3(...c.pos)), false, 'centripetal')
const lookCurve = new THREE.CatmullRomCurve3(
  CHAPTERS.map((c) => new THREE.Vector3(...c.look)), false, 'centripetal')

export function samplePath(t, out = { position: new THREE.Vector3(), target: new THREE.Vector3() }) {
  const p = THREE.MathUtils.clamp(t, 0, 1)
  posCurve.getPoint(p, out.position)
  lookCurve.getPoint(p, out.target)
  return out
}
