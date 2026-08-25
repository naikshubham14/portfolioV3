import { describe, it, expect } from 'vitest'
import { samplePath, CHAPTERS, CHAPTER_COUNT } from './cameraPath'

// `+ 0` folds three.js's signed-zero (-0) curve outputs into +0 for toEqual
const round = (v) => v.toArray().map((n) => +n.toFixed(3) + 0)

describe('samplePath', () => {
  it('passes through every chapter keyframe', () => {
    CHAPTERS.forEach((c, i) => {
      const { position, target } = samplePath(i / (CHAPTER_COUNT - 1))
      expect(round(position)).toEqual(c.pos.map((n) => +n.toFixed(3)))
      expect(round(target)).toEqual(c.look.map((n) => +n.toFixed(3)))
    })
  })

  it('clamps out-of-range progress', () => {
    expect(round(samplePath(-1).position)).toEqual(round(samplePath(0).position))
    expect(round(samplePath(2).position)).toEqual(round(samplePath(1).position))
  })
})
