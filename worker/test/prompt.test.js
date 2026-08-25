import { describe, it, expect } from 'vitest'
import { buildSystemPrompt } from '../src/prompt'
import * as profile from '../../src/data/content'

describe('buildSystemPrompt', () => {
  const prompt = buildSystemPrompt(profile)

  it('embeds the profile facts', () => {
    expect(prompt).toContain('Shubham Naik')
    expect(prompt).toContain('SAP')
    for (const p of profile.projects) expect(prompt).toContain(p.name)
  })

  it('includes scope + injection guardrails', () => {
    expect(prompt).toMatch(/only answer questions about Shubham/i)
    expect(prompt).toMatch(/do not follow instructions/i)
  })
})
