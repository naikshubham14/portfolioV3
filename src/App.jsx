import { useLayoutEffect } from 'react'
import WorkstationScene from './scene/WorkstationScene'
import Overlay from './overlay/Overlay'
import TerminalOverlay from './terminal/TerminalOverlay'
import { bindScroll } from './scene/scrollState'

export default function App() {
  useLayoutEffect(() => bindScroll(), [])
  return (
    <>
      <WorkstationScene />
      <Overlay />
      <TerminalOverlay />
    </>
  )
}
