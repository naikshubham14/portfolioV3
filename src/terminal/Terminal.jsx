import { useEffect, useRef, useState } from 'react'
import { personal } from '../data/content'
import { handleCommand } from './commands'

const BOOT = [
  { who: 'sys', text: `ask-shubham v1.0 — proxy agent for ${personal.name}` },
  { who: 'sys', text: 'trained on his resume, projects and patents. type `help` for commands.' },
]

export default function Terminal({ onAsk }) {
  const [lines, setLines] = useState(BOOT)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const endRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }) }, [lines])

  useEffect(() => {
    if (!busy && !('ontouchstart' in window)) inputRef.current?.focus()
  }, [busy])

  async function submit(e) {
    e.preventDefault()
    if (busy) return
    const text = input
    setInput('')
    const r = handleCommand(text, personal)
    if (r.type === 'noop') return
    if (r.type === 'clear') return setLines([])
    setLines((l) => [...l, { who: 'you', text }])
    if (r.type === 'open') window.open(r.url, '_blank', 'noopener')
    if (r.output) return setLines((l) => [...l, { who: 'proxy', text: r.output }])

    // r.type === 'chat' → stream from the worker
    setBusy(true)
    setLines((l) => [...l, { who: 'proxy', text: '' }])
    try {
      await onAsk(text, (delta) =>
        setLines((l) => {
          const next = [...l]
          next[next.length - 1] = { who: 'proxy', text: next.at(-1).text + delta }
          return next
        }),
      )
    } catch (err) {
      setLines((l) => {
        const next = [...l]
        // drop the pending proxy line only if nothing streamed into it
        if (next.at(-1)?.who === 'proxy' && next.at(-1).text === '') next.pop()
        return [...next, { who: 'sys', text: err.message }]
      })
    }
    setBusy(false)
  }

  return (
    <div className="font-mono-term flex h-full flex-col text-sm leading-relaxed">
      <div className="flex-1 overflow-y-auto pr-2">
        {lines.map((l, i) => (
          <p key={i} className="whitespace-pre-wrap">
            {l.who === 'you' && <span className="text-[var(--amber)]">❯ </span>}
            <span className={l.who === 'sys' ? 'text-[var(--cream)]/50' : 'text-[var(--cream)]'}>
              {l.text}
            </span>
          </p>
        ))}
        {busy && <p className="animate-pulse text-[var(--amber)]">▊</p>}
        <div ref={endRef} />
      </div>
      <form onSubmit={submit} className="mt-3 flex items-center gap-2 border-t border-[var(--cream)]/15 pt-3">
        <span className="text-[var(--amber)]">❯</span>
        <input
          ref={inputRef}
          autoFocus={!('ontouchstart' in window)}
          disabled={busy}
          aria-label="ask about Shubham"
          maxLength={2000}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={busy ? 'thinking…' : 'ask about my work, projects, skills…'}
          className="flex-1 bg-transparent text-[var(--cream)] outline-none placeholder:text-[var(--cream)]/30"
        />
      </form>
    </div>
  )
}
