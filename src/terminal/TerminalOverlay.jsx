import { useEffect, useState } from 'react'
import Terminal from './Terminal'
import { personal } from '../data/content'
import { scrollState } from '../scene/scrollState'

async function offlineAsk(_text, onDelta) {
  onDelta(`the proxy backend isn't wired up yet — reach the real one at ${personal.email}`)
}

export default function TerminalOverlay({ onAsk = offlineAsk }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const check = () => setVisible(scrollState.progress > 0.92)
    check() // handle loading mid-page (browser scroll restoration)
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [])

  function exit() {
    const max = document.documentElement.scrollHeight - window.innerHeight
    window.scrollTo({ top: max * 0.8, behavior: 'smooth' })
  }

  return (
    <div
      role="dialog"
      aria-label="ask-shubham terminal"
      aria-hidden={!visible}
      onKeyDown={(e) => { if (e.key === 'Escape') exit() }}
      className={`fixed inset-0 z-20 flex items-center justify-center bg-[#0d0916]/85 backdrop-blur transition-opacity duration-700 ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      <div className="flex h-[70vh] w-[min(90vw,52rem)] flex-col rounded-lg border border-[var(--amber)]/30 bg-[#131020]/95 p-5 shadow-2xl">
        <div className="mb-3 flex items-center gap-2">
          <button onClick={exit} aria-label="close terminal"
            className="h-3 w-3 cursor-pointer rounded-full" style={{ background: '#ff5f57' }} />
          {['#febc2e', '#28c840'].map((c) => (
            <span key={c} className="h-3 w-3 rounded-full" style={{ background: c }} />
          ))}
          <span className="font-mono-term ml-2 text-xs text-[var(--cream)]/50">
            shubham@workstation — ask-shubham
          </span>
          <a href={personal.resumeUrl} download
            className="font-mono-term ml-auto text-xs text-[var(--amber)] hover:underline">
            resume.pdf ↓
          </a>
        </div>
        {visible && <Terminal onAsk={onAsk} />}
      </div>
    </div>
  )
}
