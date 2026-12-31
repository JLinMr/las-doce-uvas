import { useCallback, useEffect, useRef, useState } from "react"
import { useSound } from "./audio/useSound.js"
import { labels, titles } from "./content/ritual.js"
import Actions from "./ritual/Actions.jsx"
import Dial from "./ritual/Dial.jsx"
import { leadTime } from "./ritual/time.js"
import { useRitual } from "./ritual/useRitual.js"
import Night from "./sky/Night.jsx"
import { Icon, Modal } from "./ui/Controls.jsx"
import { Instructions } from "./ui/Instructions.jsx"
import { WishEditor } from "./wishes/WishEditor.jsx"
import { useWishes } from "./wishes/useWishes.js"
import ZonePicker from "./zones/ZonePicker.jsx"

const audioLeadTime = leadTime + 5000

function Title({ done }) {
  const stars = side => <span className={"gleam " + side} aria-hidden="true">
    <svg><use href="#i-star" /></svg><svg><use href="#i-star" /></svg>
  </span>
  return <div className="title-block">
    <h1 className="relative" key={done}>
      {stars("left")}<span id="title">{done ? titles.newYear : titles.ritual}</span>{stars("right")}
    </h1>
    <p id="spanish" lang="es" className="flex items-center justify-center uppercase">{titles.spanish}</p>
  </div>
}

export default function App() {
  const [message, setMessage] = useState("")
  const toastTimer = useRef(null)
  const notify = useCallback(text => {
    clearTimeout(toastTimer.current)
    setMessage(text)
    toastTimer.current = setTimeout(() => setMessage(""), 2200)
  }, [])
  useEffect(() => () => clearTimeout(toastTimer.current), [])
  const scene = useRitual(notify)
  const { start, now, phase, year, location, selection, simulated, finished } = scene
  const idle = phase === "idle"
  const armed = start - now <= audioLeadTime
  // 只在首次打开且距离准备铃还有余量时入场。交互直接结束动画，不拦截事件。
  const [opening, setOpening] = useState(() =>
    idle && !armed && !document.hidden &&
    window.matchMedia("(prefers-reduced-motion: no-preference)").matches)
  const skipIntro = opening ? () => setOpening(false) : undefined
  // 提前 5 秒安排实时音效，不依赖页面恰好在零点被唤醒。
  const sound = useSound(!finished && armed ? start : null, notify)
  // 等待播放检查期间，用户主动打开的弹窗优先。
  const [requestedModal, setModal] = useState(() => idle && !document.hidden ? "entry" : null)
  const entryModal = idle && sound.askOnEntry ? "sound" : null
  const modal = requestedModal === "entry" ? entryModal : requestedModal
  const { wishes, stored, editWish } = useWishes(year)

  useEffect(() => {
    if (!idle) setModal(null)
  }, [idle, simulated])

  function closeModal() {
    setModal(null)
  }

  function escape(event) {
    if (event.key === "Escape" && !event.defaultPrevented && !modal && (simulated || finished)) {
      scene.reset()
    }
  }

  const soundTitle = labels.sound(sound.enabled)
  const mode = finished ? "done" : idle ? "idle" : simulated ? "demo" : "live"
  const clockTime = mode === "demo" ? scene.midnight + (now - start) : now
  return <div onKeyDown={escape} data-intro={opening && idle ? "" : undefined}
    onPointerDownCapture={skipIntro} onFocusCapture={skipIntro}
    onAnimationEnd={opening ? event => {
      if (event.animationName === "intro-night") setOpening(false)
    } : undefined}>
    <Night celebrating={finished} />
    <header className="topbar absolute inset-x-0 z-20 flex items-center justify-between">
      <div className="wordmark flex items-center">
        <img src="/grapes.svg" width="40" height="44" alt="" />
        <span lang="es">Nochevieja</span>
      </div>
      <div className="tools flex items-center">
        <ZonePicker now={clockTime} selection={selection} location={location} onSelect={scene.select}
          locked={!idle && !finished} simulating={mode === "demo"} />
        <button className="top-control round grid place-items-center" id="volume" title={soundTitle}
          aria-label={soundTitle} aria-pressed={sound.enabled} onClick={sound.toggle}>
          <Icon key={sound.enabled} name={sound.enabled ? "speaker" : "muted"} />
        </button>
        <button className="top-control round grid place-items-center" id="help" title={labels.help} aria-label={labels.help}
          aria-haspopup="dialog" onClick={() => setModal("help")}><Icon name="help" /></button>
      </div>
    </header>
    <main className="relative z-10 flex min-h-svh flex-col items-center justify-center text-center"
      id="ritual" data-mode={mode} data-phase={phase}>
      <Title done={finished} />
      <Dial scene={scene} clockTime={clockTime} wishes={wishes} preview={sound.preview} />
      <Actions scene={scene} sound={sound} armed={armed} hasWishes={wishes.some(wish => wish.trim())}
        onWrite={() => setModal("wishes")} />
    </main>
    <Modal id="sound-prompt" title="听钟声，迎新年" open={modal === "sound"} onClose={closeModal} closable={false}>
      <p className="text-center text-balance">四声准备铃响起时，拿好葡萄。<br />零点钟响十二声，一声一个愿望。</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button className="action primary font-semibold" onClick={() => { sound.enable(); closeModal() }}>
          开启声音
        </button>
        <button className="action secondary font-semibold" onClick={closeModal}>等会再开</button>
      </div>
    </Modal>
    <Instructions open={modal === "help"} onClose={closeModal} />
    <WishEditor open={modal === "wishes"} year={year} wishes={wishes} stored={stored}
      onEdit={editWish} onClose={closeModal} />
    <a id="source-link" href="https://github.com/JLinmr/las-doce-uvas" target="_blank" rel="noreferrer"
      aria-label="在 GitHub 查看开源项目">GitHub 开源项目</a>
    {message && <div id="toast" key={message} className="pointer-events-none fixed left-1/2 z-40 -translate-x-1/2 rounded-full px-5 py-3 text-center text-sm"
      role="status">{message}</div>}
  </div>
}
