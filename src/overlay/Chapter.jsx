import { motion as Motion } from 'framer-motion'

// One scroll chapter: tall section with a full-height sticky stage so content
// stays on screen while the camera flies. `side` keeps text off the 3D target.
export default function Chapter({ side = 'left', children, first = false }) {
  return (
    <section className={first ? 'h-screen' : 'h-[140vh]'}>
      <div className="sticky top-0 flex h-screen items-center px-6 md:px-16">
        <Motion.div
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ amount: 0.4 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className={`w-full max-w-md rounded-xl bg-black/25 p-6 backdrop-blur-sm md:max-w-lg ${
            side === 'right' ? 'ml-auto' : ''
          }`}
        >
          {children}
        </Motion.div>
      </div>
    </section>
  )
}
