import { useLayoutEffect, useRef } from "react"
import { cues } from "../content/ritual.js"
import { countdownTime, durationParts, quarterOffsets, ringInterval, zonedTime } from "./time.js"
import { months, wishFor } from "../wishes/wishes.js"
import Grapes from "./Grapes.jsx"
import { Wish } from "../wishes/Wish.jsx"
import Bell from "./Bell.jsx"

const pad = value => String(value).padStart(2, "0")

// 每一位独立更新。旧数字只用于过渡，计时值始终来自当前时钟。
function Digit({ value }) {
  const previous = useRef(value)
  const node = useRef(null)
  useLayoutEffect(() => {
    if (previous.current !== value) node.current.dataset.previous = previous.current
    previous.current = value
  }, [value])
  return <em ref={node} key={value}>{value}</em>
}

function ClockValue({ id, value }) {
  const [tens, ones] = pad(value)
  return <b id={id}><Digit value={tens} /><Digit value={ones} /></b>
}

function ClockDigits({ hours, minutes, seconds, local = false }) {
  return <div className="countdown flex items-center justify-center" id="countdown">
    <div><ClockValue id="hours" value={hours} /><span>{local ? "时" : "小时"}</span></div><i />
    <div><ClockValue id="minutes" value={minutes} /><span>{local ? "分" : "分钟"}</span></div><i />
    <div><ClockValue id="seconds" value={seconds} /><span>秒</span></div>
  </div>
}

function Clock({ scene, clockTime }) {
  const { year, phase, start, now, quarter, location } = scene
  if (phase === "prepare") {
    const time = zonedTime(clockTime, location.zone)
    return <>
      <p id="cue" key={quarter}>{cues.prepare(quarter, quarterOffsets.length)}</p>
      <ClockDigits local hours={time.hour} minutes={time.minute} seconds={time.second} />
    </>
  }
  const parts = durationParts(start - now)
  return <>
    <p id="cue" data-days={parts.days || undefined}>距离 <span id="year">{year}</span> 年还有<span id="days">{parts.days ? " " + parts.days + " 天" : ""}</span></p>
    <ClockDigits {...parts} />
  </>
}

function Round({ scene, wishes, clockTime }) {
  const { phase, count, seconds, year } = scene
  const switching = phase === "countdown" && seconds === countdownTime / 1000
  const ringing = phase === "ring"
  const time = (switching || ringing) && zonedTime(clockTime, scene.location.zone)
  const digits = time && <ClockDigits local hours={time.hour} minutes={time.minute} seconds={time.second} />
  const index = count - 1
  let cue, value, text
  switch (phase) {
    case "countdown":
      cue = cues.countdown
      value = seconds
      text = cues.wish
      break
    case "ring":
      cue = cues.month(count, months[index])
      text = wishFor(wishes, index)
      break
    case "done":
      cue = cues.celebration
      value = year
      text = cues.blessing
      break
  }
  return <>
    <p id="cue" key={cue}>{cue}</p>
    <div className={switching ? "round-display switching" : "round-display"} id="round-display">
      {switching && <div className="clock-out" aria-hidden="true">{digits}</div>}
      {/* 右上角已有可读时钟，避免读屏每秒重复播报整条愿望。 */}
      {ringing
        ? <div id="ring-clock" aria-hidden="true">{digits}</div>
        : <div id="round-number"><b key={value}>{value}</b></div>}
      <Wish key={phase + count} text={text} autoScroll />
    </div>
  </>
}

function Progress({ beginning }) {
  const circle = useRef(null)
  useLayoutEffect(() => {
    const track = circle.current
    let frame
    function draw() {
      const fraction = Math.max(0, Math.min(1, (Date.now() - beginning) / ringInterval))
      track.style.strokeDashoffset = fraction
      if (fraction < 1) frame = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [beginning])
  return <svg className="beat-track pointer-events-none absolute inset-0 size-full" viewBox="0 0 600 600" aria-hidden="true">
    <circle ref={circle} id="beat-progress" cx="300" cy="300" r="211" fill="none" stroke="currentColor"
      strokeWidth="4" pathLength="1" strokeDasharray="1" />
  </svg>
}

export default function Dial({ scene, clockTime, wishes, preview }) {
  const { phase, count, quarter } = scene
  const beginning = phase === "ring" ? scene.start + (count - 1) * ringInterval : null
  const beat = phase === "prepare" ? quarter : phase === "ring" ? count : 0
  const bellKey = phase === "idle" ? preview : phase + beat
  const idle = phase === "idle"
  return <div className="dial relative isolate shrink-0">
    <img src="/art/dial.svg" className="absolute inset-0 size-full select-none" alt="" draggable="false" />
    <div className="leaves pointer-events-none absolute inset-0" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => <img key={i} src="/art/leaf.svg" alt="" />)}
    </div>
    {beginning !== null && <Progress beginning={beginning} />}
    <Grapes phase={phase} count={count} beginning={beginning} wishes={wishes} />
    <div className="dial-center pointer-events-none absolute inset-0 grid place-items-center content-center"
      role={idle || phase === "prepare" ? "timer" : "status"} aria-atomic="true">
      <Bell key={bellKey} ringing={Boolean(idle ? preview : beat)} />
      {idle || phase === "prepare"
        ? <Clock key={phase + scene.location.zone} scene={scene} clockTime={clockTime} />
        : <Round scene={scene} wishes={wishes} clockTime={clockTime} />}
      <div className="flourish flex items-center justify-center" aria-hidden="true">
        <svg className="size-full"><use href="#i-star" /></svg>
      </div>
    </div>
  </div>
}
