import { useLayoutEffect } from 'react'
import WorkstationScene from './scene/WorkstationScene'
import Overlay from './overlay/Overlay'
import { bindScroll } from './scene/scrollState'

export default function App() {
  useLayoutEffect(() => bindScroll(), [])
  return (
    <>
      <WorkstationScene />
      <Overlay />
    </>
  )
}
