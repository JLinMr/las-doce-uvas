import { useEffect, useRef, useState } from "react"
import { cities, locationName } from "./zones.js"
import { zonedTime } from "../ritual/time.js"
import { Icon } from "../ui/Controls.jsx"

export default function ZonePicker({ now, selection, location, onSelect, locked, simulating }) {
  const [open, setOpen] = useState(false)
  const panel = useRef(null)
  const toggle = useRef(null)
  const { zone } = location
  const { date, clock } = zonedTime(now, zone)
  const label = simulating ? "模拟时间" : locationName(location)
  const timeLabel = `${label} ${clock}`

  useEffect(() => {
    if (locked) setOpen(false)
  }, [locked])

  useEffect(() => {
    if (!open) return
    const options = panel.current.querySelector("#zone-options")
    const selected = options.querySelector('[aria-pressed="true"]')
    const initial = selected ?? options.firstElementChild
    initial.focus()
    function outside(event) {
      if (!panel.current.contains(event.target)) setOpen(false)
    }
    document.addEventListener("pointerdown", outside)
    document.addEventListener("focusin", outside)
    return () => {
      document.removeEventListener("pointerdown", outside)
      document.removeEventListener("focusin", outside)
    }
  }, [open])

  function close() {
    setOpen(false)
    toggle.current.focus()
  }

  function select(value) {
    close()
    onSelect(value)
  }

  function onKeyDown(event) {
    if (!open) return
    if (event.key === "Escape") {
      event.preventDefault()
      close()
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault()
      const rows = [...panel.current.querySelectorAll("#zone-options button")]
      const step = event.key === "ArrowDown" ? 1 : -1
      const index = rows.indexOf(event.target)
      rows[index === -1 ? 0 : (index + step + rows.length) % rows.length].focus()
    }
  }

  return <div className="relative" ref={panel} onKeyDown={onKeyDown}>
    <button className="top-control zone-button flex items-center" type="button" id="zone-toggle" ref={toggle}
      aria-expanded={open} aria-controls="zone-list" aria-label={locked ? timeLabel : `切换跨年时区，当前为${timeLabel}`}
      title={simulating ? "模拟时间" : `${zone}  ${date}`} disabled={locked}
      onClick={() => setOpen(!open)}>
      <Icon name={simulating ? "play" : "globe"} className="globe" />
      <span id="zone-name" key={label}>{label}</span>
      <time id="local-clock" key={"clock-" + label} className="tabular-nums" dateTime={date + "T" + clock}>{clock}</time>
      {!locked && <Icon name="down" className="chevron" />}
    </button>
    <section id="zone-list" className="panel absolute z-30 overflow-y-auto" aria-labelledby="zone-heading" hidden={!open} inert={!open}>
      <div className="flex items-center justify-between px-3 pb-3 pt-2 text-sm">
        <h2 id="zone-heading" className="font-medium tracking-wider">选择跨年时区</h2>
        {selection && <button className="text-gold hover:underline" onClick={() => select(null)}>跟随设备</button>}
      </div>
      <div id="zone-options">
        {open && cities.map(entry => {
          const local = entry.zone === zone ? { date, clock } : zonedTime(now, entry.zone)
          return <button key={entry.zone} data-zone={entry.zone} aria-pressed={entry.zone === zone}
            onClick={() => select(entry.zone)}>
            <span>{locationName(entry)}</span>
            <time title={local.date} dateTime={local.date + "T" + local.clock}>
              {local.date.slice(5).replace("-", "/")} {local.clock}
            </time>
            <Icon name="check" />
          </button>
        })}
      </div>
    </section>
  </div>
}
