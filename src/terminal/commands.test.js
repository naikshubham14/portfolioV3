import { describe, it, expect } from 'vitest'
import { handleCommand } from './commands'

const links = {
  resumeUrl: '/resume.pdf',
  email: 'a@b.c',
  github: 'https://github.com/x',
  linkedin: 'https://linkedin.com/in/x',
}

describe('handleCommand', () => {
  it('help lists the available commands', () => {
    const r = handleCommand('help', links)
    expect(r.type).toBe('local')
    for (const cmd of ['help', 'resume', 'contact', 'clear']) {
      expect(r.output).toContain(cmd)
    }
  })

  it('resume opens the pdf', () => {
    expect(handleCommand('  RESUME ', links)).toEqual({
      type: 'open', url: '/resume.pdf', output: 'opening resume…',
    })
  })

  it('contact prints all the links', () => {
    const r = handleCommand('contact', links)
    expect(r.type).toBe('local')
    expect(r.output).toContain('a@b.c')
    expect(r.output).toContain('github.com/x')
    expect(r.output).toContain('linkedin.com/in/x')
  })

  it('clear and empty input', () => {
    expect(handleCommand('clear', links).type).toBe('clear')
    expect(handleCommand('   ', links).type).toBe('noop')
  })

  it('anything else goes to the LLM', () => {
    expect(handleCommand('what did you build at SAP?', links).type).toBe('chat')
  })
})
