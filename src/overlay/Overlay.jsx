import Chapter from './Chapter'
import { personal, experience, projects, skills } from '../data/content'

const label = 'font-mono-term text-xs uppercase tracking-[0.25em] text-[var(--amber)]'
const h2 = 'font-serif-display mt-3 text-4xl md:text-5xl leading-tight'
const body = 'mt-4 text-sm leading-relaxed text-[var(--cream)]/85'

export default function Overlay() {
  return (
    <main className="relative z-10">
      {/* 1 — hero: wide shot, minimal text */}
      <Chapter first side="left">
        <p className={label}>Bengaluru · golden hour</p>
        <h1 className="font-serif-display text-5xl leading-tight md:text-7xl">
          {personal.name.split(' ')[0]} builds<br />
          machines <em className="text-[var(--amber)]">that reason.</em>
        </h1>
        <p className={body}>{personal.title} — {personal.tagline}</p>
        <p className="mt-8 animate-bounce font-mono-term text-xs text-[var(--cream)]/50">
          scroll to look around ↓
        </p>
      </Chapter>

      {/* 2 — about: personal corner */}
      <Chapter side="right">
        <p className={label}>02 · the human</p>
        <h2 className={h2}>Lived-in, like this desk.</h2>
        <p className={body}>{personal.bio}</p>
      </Chapter>

      {/* 3 — experience: laptop */}
      <Chapter side="left">
        <p className={label}>03 · the work</p>
        <h2 className={h2}>Four years, prototype to production.</h2>
        {experience.map((job) => (
          <div key={job.company} className="mt-5">
            <p className="font-mono-term text-sm text-[var(--amber)]">
              {job.company} · {job.role}
            </p>
            <p className="text-xs text-[var(--cream)]/60">{job.period}</p>
            <p className={body}>{job.bullets[1] ?? job.bullets[0]}</p>
          </div>
        ))}
      </Chapter>

      {/* 4 — patent: framed certificate */}
      <Chapter side="left">
        <p className={label}>04 · on the wall</p>
        <h2 className={h2}>Patent pending.</h2>
        <p className={body}>
          Co-invented an AST-based code-context retrieval framework that lets AI
          agents extract code context deterministically — replacing grep and
          semantic search. 25% first-pass accuracy lift, 60% fewer tokens per
          agent call, 95% retrieval completeness. Shipped 6+ months before
          Copilot Workspace had anything similar.
        </p>
      </Chapter>

      {/* 5 — projects: vinyl sleeves */}
      <Chapter side="right">
        <p className={label}>05 · the discography</p>
        <h2 className={h2}>Side projects, pressed to vinyl.</h2>
        {projects.map((p) => (
          <div key={p.name} className="mt-4">
            <a href={p.live} target="_blank" rel="noreferrer"
              className="font-mono-term text-sm text-[var(--amber)] underline-offset-4 hover:underline">
              {p.name} ↗
            </a>
            <a href={p.github} target="_blank" rel="noreferrer"
              className="font-mono-term ml-3 text-xs text-[var(--cream)]/60 underline-offset-4 hover:underline">
              github
            </a>
            <p className="text-xs text-[var(--cream)]/85">{p.tagline}</p>
          </div>
        ))}
      </Chapter>

      {/* 6 — skills: bookshelf */}
      <Chapter side="right">
        <p className={label}>06 · the shelf</p>
        <h2 className={h2}>Well-thumbed.</h2>
        {Object.entries(skills).map(([cat, list]) => (
          <div key={cat} className="mt-4">
            <p className="font-mono-term text-xs text-[var(--amber)]">{cat}</p>
            <p className="text-xs leading-relaxed text-[var(--cream)]/75">{list.join(' · ')}</p>
          </div>
        ))}
      </Chapter>

      {/* 7 — finale: runway into the monitor; the terminal overlay takes over */}
      <section aria-hidden="true" className="h-[160vh]" />
    </main>
  )
}
