import { useCallback, useEffect, useRef, useState } from "react"
import { createSound } from "./sound.js"

function isMuted() {
  try {
    return localStorage.getItem("uvas-sound") === "off"
  } catch {
    return false
  }
}

function saveMuted(muted) {
  try {
    if (muted) localStorage.setItem("uvas-sound", "off")
    else localStorage.removeItem("uvas-sound")
  } catch { /* 存储失败不影响本次开关。 */ }
}

export function useSound(start, notify) {
  const [audio] = useState(createSound)
  const [status, setStatus] = useState("off")
  const enabled = status === "on"
  const [preview, setPreview] = useState(0)
  // 试听和跨年排程共用一个请求序号，静音、退出或重新排程都会使旧请求失效。
  const request = useRef(0)
  const unavailable = useCallback((message = "请点右上角的扬声器开启声音") => {
    setStatus("off")
    notify(message)
  }, [notify])
  const loadError = "未能加载钟声，请点扬声器重试"

  function enable(listen = false) {
    const id = ++request.current
    audio.stop()
    // 在点击事件中重新尝试解锁，兼容移动浏览器的自动播放限制。
    audio.unlock().then(async success => {
      if (id !== request.current) return
      if (!success) unavailable()
      else if (listen && !start) {
        const loaded = await audio.loadBells()
        if (id !== request.current) return
        if (!loaded) return unavailable(loadError)
        audio.preview()
        setPreview(value => value + 1)
      }
    })
    setStatus("on")
    saveMuted(false)
  }

  function toggle() {
    if (enabled) {
      request.current++
      audio.stop()
      setStatus("off")
      saveMuted(true)
      notify("已静音")
    } else {
      enable()
      notify("已开启声音")
    }
  }

  useEffect(() => {
    audio.preload()
    // 只记住主动静音。每次进入都以当前 AudioContext 能否运行来判断是否需要点击。
    if (!isMuted()) {
      const id = ++request.current
      audio.unlock().then(allowed => {
        if (id === request.current) setStatus(allowed ? "on" : "blocked")
      })
    }
    return () => {
      request.current++
      audio.stop()
    }
  }, [audio])

  useEffect(() => {
    if (!enabled || !start) return
    async function schedule(tolerance) {
      const id = ++request.current
      audio.stop()
      const success = await audio.unlock()
      if (id !== request.current) return
      if (!success) return unavailable()
      const loaded = await audio.loadBells()
      if (id !== request.current) return
      if (!loaded) return unavailable(loadError)
      audio.schedule(start, tolerance)
    }
    function resume() {
      if (!document.hidden) schedule(0)
    }
    schedule(250)
    document.addEventListener("visibilitychange", resume)
    return () => {
      request.current++
      audio.stop()
      document.removeEventListener("visibilitychange", resume)
    }
  }, [audio, enabled, start, unavailable])

  return { enabled, askOnEntry: status === "blocked", toggle, preview, enable }
}
