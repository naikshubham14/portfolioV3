import { useLayoutEffect } from 'react'
import WorkstationScene from './scene/WorkstationScene'
import { bindScroll } from './scene/scrollState'

export default function App() {
  useLayoutEffect(() => bindScroll(), [])
  return (
    <>
      <WorkstationScene />
      {/* temporary scroll runway until the Overlay lands in Task 5 */}
      <div style={{ height: '800vh' }} />
    </>
  )
}
