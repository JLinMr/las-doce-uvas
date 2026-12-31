import { useCallback, useEffect, useRef, useState } from "react"
import { Icon } from "../ui/Controls.jsx"
import { OpenGrape } from "../wishes/Wish.jsx"
import { eatDelay } from "./eat.js"
import { months, wishFor } from "../wishes/wishes.js"

const rotations = [-11, 14, -7, 8, -16, 6, -5, 18, 11, -12, -19, 10]
const grapes = [1, 5, 4, 3, 1, 2, 6, 4, 5, 3, 2, 6].map((fruit, i) => {
  // 位置与向内弹起的位移共用径向向量，不依赖 CSS 三角函数。
  const x = Math.sin(i * Math.PI / 6)
  const y = -Math.cos(i * Math.PI / 6)
  return {
    fruit,
    style: {
      left: 50 + x * 42.2 + "%",
      top: 50 + y * 42.2 + "%",
      "--lift-x": -10 * x + "%",
      "--lift-y": -10 * y + "%",
      "--angle": rotations[i] + "deg",
      "--order": i,
    },
  }
})

function release(grip) {
  if (!grip.current) return
  const { button, id } = grip.current
  grip.current = null
  delete button.dataset.hold
  button.style.removeProperty("--pull")
  button.style.removeProperty("--tilt")
  if (button.hasPointerCapture?.(id)) button.releasePointerCapture?.(id)
}

// 只有当前这一颗会挂载。果肉的亮边与裁切共用同一段弧线，照片的透明通道限定果实外轮廓。
function Bite({ src, id }) {
  const mask = `url("${src}")`
  const edge = `bite-edge-${id}`
  const rest = `bite-rest-${id}`
  const pulp = `bite-pulp-${id}`
  return <svg className="bite" viewBox="0 0 100 100" aria-hidden="true" style={{ maskImage: mask, WebkitMaskImage: mask }}>
    <defs>
      <path id={edge} d="M-80-80H42V7C32 19 37 33 50 33C43 46 55 58 68 52C70 67 90 67 98 55H180V180H-80Z" />
      <clipPath id={rest}><use className="cut" href={`#${edge}`} /></clipPath>
      <linearGradient id={pulp} x2=".9" y2=".6" gradientUnits="objectBoundingBox">
        <stop offset=".4" stopColor="#c6dc58" />
        <stop offset=".55" stopColor="#fffccb" />
        <stop offset=".72" stopColor="#dbec72" />
      </linearGradient>
    </defs>
    <g clipPath={`url(#${rest})`}>
      <image href={src} width="100" height="100" />
      <g className="cut" fill="none" strokeLinejoin="round">
        <use href={`#${edge}`} stroke="#819524" strokeWidth="15" />
        <use href={`#${edge}`} stroke={`url(#${pulp})`} strokeWidth="12" />
        <use href={`#${edge}`} stroke="#fffedf" strokeWidth="2.5" />
      </g>
    </g>
  </svg>
}

export default function Grapes({ phase, count, beginning, wishes }) {
  const idle = phase === "idle"
  const ref = useRef(null)
  const grip = useRef(null)
  const dragged = useRef(false)
  const [opened, setOpened] = useState(null)
  // 延迟写进首帧样式。效果里再改会让 WebKit 先画末帧，整颗空掉后再跳回半颗。
  const beat = useRef(null)
  if (beat.current?.beginning !== beginning) {
    const elapsed = beginning == null ? 0 : Date.now() - beginning
    beat.current = { beginning, delay: eatDelay(elapsed) }
  }
  const close = useCallback(() => {
    setOpened(current => current && !current.closing ? { ...current, closing: true } : current)
  }, [])

  useEffect(() => {
    if (!idle) return
    function reset() {
      release(grip)
      setOpened(null)
    }
    function escape(event) {
      if (event.key !== "Escape") return
      if (grip.current) dragged.current = true
      release(grip)
      close()
    }
    window.addEventListener("keydown", escape)
    window.addEventListener("blur", reset)
    document.addEventListener("visibilitychange", reset)
    return () => {
      window.removeEventListener("keydown", escape)
      window.removeEventListener("blur", reset)
      document.removeEventListener("visibilitychange", reset)
      reset()
    }
  }, [idle, close])

  useEffect(() => {
    if (!opened || opened.closing) return
    function outside(event) {
      if (!ref.current.contains(event.target)) close()
    }
    document.addEventListener("pointerdown", outside)
    document.addEventListener("focusin", outside)
    return () => {
      document.removeEventListener("pointerdown", outside)
      document.removeEventListener("focusin", outside)
    }
  }, [opened, ref, close])

  function press(event) {
    if (!idle || opened || grip.current || !event.isPrimary || event.button !== 0) return
    const button = event.currentTarget
    dragged.current = false
    button.setPointerCapture?.(event.pointerId)
    button.dataset.hold = "press"
    grip.current = { button, id: event.pointerId, x: event.clientX, y: event.clientY, size: button.offsetWidth }
  }

  // 命中区域始终留在原位。只移动果实，越接近一颗葡萄的距离，阻力越大。
  function pull(event) {
    const held = grip.current
    if (held?.id !== event.pointerId) return
    const dx = event.clientX - held.x
    const dy = event.clientY - held.y
    const distance = Math.hypot(dx, dy)
    const slop = Math.max(8, held.size * .1)
    if (distance < slop && held.button.dataset.hold === "press") return
    dragged.current = true
    const factor = 1 / Math.hypot(1, distance / held.size)
    held.button.dataset.hold = "drag"
    held.button.style.setProperty("--pull", `${dx * factor}px, ${dy * factor}px`)
    held.button.style.setProperty("--tilt", `${dx * factor / held.size * 20}deg`)
  }

  function finish(event) {
    if (grip.current?.id !== event.pointerId) return
    release(grip)
  }

  function open(event, index) {
    if (opened) return close()
    if (!idle || (event.detail && dragged.current)) return
    setOpened({ index, closing: false })
  }

  function keyDown(event, index) {
    if (opened) return
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    ref.current.children[(index + step + grapes.length) % grapes.length].focus()
  }

  return <div id="grapes" ref={ref} className="absolute inset-0" style={{ "--beat-delay": beat.current.delay }}
    role={idle ? "group" : "img"}
    data-open-grape={idle && opened ? "" : undefined}
    aria-label={idle ? "十二个月的愿望，用方向键切换月份" : `已吃 ${count} 颗葡萄，共 ${grapes.length} 颗`}>
    {grapes.map(({ fruit, style }, i) => {
      const current = i + 1 === count && phase === "ring"
      const src = `/art/grape-${fruit}.webp`
      return <button key={i} type="button" style={style} disabled={!idle || (opened !== null && opened.index !== i)}
        tabIndex={i === (opened?.index ?? 0) ? 0 : -1}
        className={`grape${i < count ? " eaten" : ""}${current ? " current" : ""}`}
        aria-expanded={idle ? opened?.index === i : undefined}
        aria-label={idle ? `第 ${i + 1} 声，${months[i]}月，${opened?.index === i ? wishFor(wishes, i) + "，收起" : "打开愿望"}` : undefined}
        onPointerDown={press} onPointerMove={pull}
        onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
        onPointerLeave={event => {
          if (!event.currentTarget.hasPointerCapture?.(event.pointerId)) finish(event)
        }}
        onKeyDown={e => keyDown(e, i)}
        onClick={e => open(e, i)}>
        <Icon name="check" />
        <span className="berry">
          <img src={src} alt="" draggable="false" />
          {current && <Bite src={src} id={i} />}
        </span>
        {current && <span className="juice" aria-hidden="true"><i /><i /><i /></span>}
      </button>
    })}
    {idle && opened && <OpenGrape index={opened.index} grape={grapes[opened.index]}
      text={wishFor(wishes, opened.index)} closing={opened.closing} onClose={close} onEnd={setOpened} />}
  </div>
}
