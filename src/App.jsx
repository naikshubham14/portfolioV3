import { useLayoutEffect } from 'react'
import WorkstationScene from './scene/WorkstationScene'
import Overlay from './overlay/Overlay'
import TerminalOverlay from './terminal/TerminalOverlay'
import { ask } from './terminal/chatClient'
import { bindScroll } from './scene/scrollState'

function webglSupported() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

const hasWebGL = webglSupported()

export default function App() {
  useLayoutEffect(() => bindScroll(), [])
  return (
    <>
      {/* no WebGL → the DOM overlay carries the whole site on the CSS dusk gradient */}
      {hasWebGL && <WorkstationScene />}
      <Overlay />
      <TerminalOverlay onAsk={ask} />
    </>
  )
}
