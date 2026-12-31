import { useLayoutEffect, useRef, useState } from "react"
import { cues } from "../content/ritual.js"
import { ringInterval } from "../ritual/time.js"
import { Icon } from "../ui/Controls.jsx"
import { months } from "./wishes.js"

const scrollDelay = 1500

export function Wish({ text, preview = false, autoScroll = false }) {
  const node = useRef(null)
  useLayoutEffect(() => {
    const element = node.current
    const copy = element.firstElementChild
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let animation, distance

    // 结束或手动接管时才同步原生滚动位置，避免逐帧取整造成文字跳动。
    function stop() {
      if (!animation) return
      const progress = animation.effect?.getComputedTiming?.().progress ?? 0
      animation.cancel()
      animation = null
      element.scrollTop += distance * progress
    }

    function fit() {
      const line = parseFloat(getComputedStyle(element).lineHeight)
      if (copy.offsetHeight > 2 * line + 1) copy.style.lineBreak = "anywhere"
      if (!autoScroll || reduced || typeof copy.animate !== "function") return
      const overflow = copy.offsetHeight - element.clientHeight
      if (overflow === distance) return
      stop()
      distance = overflow
      if (distance <= 0 || element.scrollTop) return
      // 点开葡萄时按行数留出阅读时间，钟响时在下一声前停稳。
      const duration = preview ? Math.max(1500, distance / line * 1000) : ringInterval - scrollDelay - 150
      try {
        animation = copy.animate([
          { transform: "translate3d(0,0,0)" },
          { transform: `translate3d(0,${-distance}px,0)` },
        ], { delay: scrollDelay, duration, fill: "forwards" })
        animation.onfinish = stop
      } catch {
        // 部分 WebView 暴露了 animate 但不接受这些关键帧，保留原生滚动。
        animation = null
      }
    }
    fit()
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(fit) : null
    observer?.observe(element)
    observer?.observe(copy)
    if (!observer) window.addEventListener("resize", fit)
    element.addEventListener("pointerdown", stop)
    element.addEventListener("wheel", stop, { passive: true })
    return () => {
      observer?.disconnect()
      if (!observer) window.removeEventListener("resize", fit)
      element.removeEventListener("pointerdown", stop)
      element.removeEventListener("wheel", stop)
      stop()
    }
  }, [autoScroll, preview, text])
  return <span ref={node} id={preview ? "open-wish" : "wish"} className="wish-text">
    <span className="block">{text}</span>
  </span>
}

// 果肉占表盘宽度的 56%，飞入起点换算为相对果肉自身的百分比。
function flightOrigin(style) {
  const x = (parseFloat(style.left) - 50) / 56 * 100
  const y = (parseFloat(style.top) - 50) / 56 * 100
  return `translate(${x}%, ${y}%) rotate(${style["--angle"]}) scale(${15.5 / 56})`
}

// 飞入、剥皮、显字共用一条时间线。中途收起时从当前帧反向播放。
const duration = 920
function unfold(element, origin) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return []
  if (typeof element.animate !== "function") return null
  const animations = []
  const dial = element.closest(".dial")
  const animate = (selector, steps) => {
    const target = dial.querySelector(selector)
    animations.push(target.animate(steps, { duration, fill: "both" }))
  }
  const ease = "cubic-bezier(.24,.72,.33,1)"
  try {
    animate(".wish-fruit", [
      { transform: origin, easing: "cubic-bezier(.31,.05,.2,1)" },
      { offset: .45, transform: "translate(0,0) rotate(0deg) scale(1)" },
      { transform: "translate(0,0) rotate(0deg) scale(1)" },
    ])
    animate(".dial-center", [
      { opacity: 1, transform: "scale(1)" },
      { opacity: 0, transform: "scale(.86)", offset: .31 },
      { opacity: 0, transform: "scale(.86)" },
    ])
    // 同一个椭圆弧控制果皮的裁切和卷边。圆心下移 93%，相当于两倍高度卷边的 46.5%。
    const covered = "ellipse(96% 100% at 86% 80%)"
    animate(".peel-photo", [
      { clipPath: covered },
      { clipPath: covered, offset: .38, easing: ease },
      { clipPath: "ellipse(96% 100% at 86% 173%)" },
    ])
    animate(".peel-edge", [
      { transform: "translateY(-46.5%)" },
      { transform: "translateY(-46.5%)", offset: .38, easing: ease },
      { transform: "none" },
    ])
    animate(".flesh", [
      { opacity: 0, transform: "scale(.78)" },
      { opacity: 0, transform: "scale(.78)", offset: .32, easing: ease },
      { opacity: 1, transform: "scale(.88)", offset: .42, easing: ease },
      { opacity: 1, transform: "scale(1)" },
    ])
    animate(".wish-copy", [
      { opacity: 0, transform: "translateY(3.57%) scale(.88)" },
      { opacity: 0, transform: "translateY(3.57%) scale(.88)", offset: .56, easing: ease },
      { opacity: 1, transform: "none" },
    ])
    return animations
  } catch {
    animations.forEach(animation => animation.cancel())
    return null
  }
}

export function OpenGrape({ index, grape, text, closing, onClose, onEnd }) {
  const layer = useRef(null)
  const motion = useRef([])
  const origin = flightOrigin(grape.style)
  const [revealed, setRevealed] = useState(false)
  const [fallback, setFallback] = useState(false)
  useLayoutEffect(() => {
    const animations = unfold(layer.current, origin)
    setFallback(animations === null)
    motion.current = animations ?? []
    const [flight] = motion.current
    if (flight) flight.onfinish = () => setRevealed(true)
    return () => motion.current.forEach(animation => animation.cancel())
  }, [origin])

  useLayoutEffect(() => {
    if (!closing) return
    const [flight] = motion.current
    if (!flight && !fallback) return onEnd(null)
    if (flight) {
      flight.onfinish = () => onEnd(null)
      try {
        motion.current.forEach(animation => animation.reverse())
      } catch {
        onEnd(null)
        return
      }
    }
    // 旧 WebKit 偶尔不派发完成事件，避免透明按钮一直挡住表盘。
    const timer = setTimeout(() => onEnd(null), fallback ? 320 : duration + 80)
    return () => clearTimeout(timer)
  }, [closing, fallback, onEnd])

  function endFallback(event) {
    if (closing && event.animationName === "close-fallback") onEnd(null)
    if (!closing && event.animationName === "open-fallback-flight") setRevealed(true)
  }
  return <button type="button" ref={layer} tabIndex={-1} className="open-grape absolute inset-0"
    data-closing={closing || undefined} data-fallback={fallback || undefined}
    onAnimationEnd={fallback ? endFallback : undefined} onClick={onClose} aria-label="收起愿望">
    <span className="wish-fruit" style={{
      "--photo": `url("/art/grape-${grape.fruit}.webp")`,
      "--flight-origin": origin,
    }}>
      <span className="flesh" />
      <span className="skin"><span className="peel-photo" /><span className="peel-edge" /></span>
      <span className="wish-copy">
        <span className="wish-month">{cues.month(index + 1, months[index])}</span>
        <Icon name="star" />
        <Wish preview text={text} autoScroll={revealed && !closing} />
      </span>
    </span>
  </button>
}
