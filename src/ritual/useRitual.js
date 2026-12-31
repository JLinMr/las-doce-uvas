import { useEffect, useState } from "react"
import { leadTime, liveMidnight, ritualDuration, ritualState, zonedTime } from "./time.js"
import { locationFor, readZone, saveZone } from "../zones/zones.js"

function newSession(selection, now) {
  const location = locationFor(selection)
  const midnight = liveMidnight(now, location.zone)
  return { location, selection, midnight, demo: null, year: zonedTime(midnight, location.zone).year }
}

export function useRitual(notify) {
  const [now, setNow] = useState(Date.now)
  const [session, setSession] = useState(() => newSession(readZone(), now))
  const { midnight, selection, demo } = session
  const simulated = demo !== null && now < midnight - leadTime
  const start = simulated ? demo : midnight
  const state = ritualState(now - start)

  useEffect(() => {
    let timer
    function sync() {
      clearTimeout(timer)
      const time = Date.now()
      setNow(time)
      // 同时照顾整秒变化的当地时钟和从任意毫秒开始的模拟。
      const wallTick = 1000 - time % 1000
      const demoTick = 1000 - ((time - start) % 1000 + 1000) % 1000
      timer = setTimeout(sync, Math.min(wallTick, demoTick))
    }
    function resume() {
      if (document.hidden) return
      const time = Date.now()
      if (selection === null && locationFor(null).zone !== session.location.zone) {
        setSession(newSession(null, time))
      }
      sync()
    }
    sync()
    document.addEventListener("visibilitychange", resume)
    window.addEventListener("pageshow", resume)
    return () => {
      clearTimeout(timer)
      document.removeEventListener("visibilitychange", resume)
      window.removeEventListener("pageshow", resume)
    }
  }, [start, selection, session.location.zone])

  function reset(zone = selection) {
    const time = Date.now()
    setNow(time)
    setSession(newSession(zone, time))
  }

  function select(zone) {
    saveZone(zone)
    if (zone !== selection) reset(zone)
  }

  function simulate() {
    const time = Date.now()
    const live = liveMidnight(time, session.location.zone)
    // 模拟要在当地跨年进入准备阶段前结束。
    if (time + leadTime + ritualDuration > live - leadTime) {
      reset()
      notify("快到零点了，请等准备铃响起")
      return
    }
    setNow(time)
    setSession({ ...session, midnight: live, demo: time + leadTime })
  }

  return { ...session, ...state, now, start, simulated, reset, select, simulate }
}
