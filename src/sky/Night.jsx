import { useEffect, useRef } from "react"
import { createSky } from "./sky.js"

export default function Night({ celebrating }) {
  const sky = useRef(null)
  const back = useRef(null)
  const front = useRef(null)
  useEffect(() => {
    const scene = createSky(back.current, front.current)
    sky.current = scene
    return () => scene.destroy()
  }, [])
  useEffect(() => {
    if (!celebrating) return
    const scene = sky.current
    scene.celebrate()
    return () => scene.reset()
  }, [celebrating])
  return <div id="night" className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
    <canvas ref={back} id="sky" className="absolute inset-0 size-full" />
    <div className="skyline absolute inset-x-0 bottom-0" />
    <canvas ref={front} id="sparks" className="absolute inset-0 size-full" />
  </div>
}
