import { describe, it, expect } from 'vitest'
import { validMessages } from '../src/index'

const msg = (role, content) => ({ role, content })

describe('validMessages', () => {
  it('accepts a normal history', () => {
    expect(validMessages([msg('user', 'hi'), msg('assistant', 'hello'), msg('user', 'more')])).toBe(true)
  })
  it('rejects non-arrays and empties', () => {
    expect(validMessages(undefined)).toBe(false)
    expect(validMessages('hi')).toBe(false)
    expect(validMessages([])).toBe(false)
  })
  it('rejects null or garbage elements without throwing', () => {
    expect(validMessages([null])).toBe(false)
    expect(validMessages([42])).toBe(false)
  })
  it('rejects bad roles, non-string or oversized content', () => {
    expect(validMessages([msg('system', 'x')])).toBe(false)
    expect(validMessages([msg('user', 5)])).toBe(false)
    expect(validMessages([msg('user', 'x'.repeat(2001))])).toBe(false)
  })
  it('rejects more than 16 messages', () => {
    expect(validMessages(Array.from({ length: 17 }, () => msg('user', 'x')))).toBe(false)
  })
})
