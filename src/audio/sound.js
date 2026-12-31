import { quarterOffsets, ringInterval, totalRings } from "../ritual/time.js"

// 两段实录均按原速播放，录音与剪辑的署名及许可见 public/audio/credits.txt。
export const bellSchedule = [
  ...quarterOffsets.map(at => ({ at, sound: "quarter" })),
  ...Array.from({ length: totalRings }, (_, i) => ({ at: i * ringInterval, sound: "bell" })),
]

async function fetchRecording(name) {
  const response = await fetch(`/audio/samariter-${name}.wav`)
  if (!response.ok) throw new Error("无法加载钟声")
  return response.arrayBuffer()
}

export function createSound() {
  let ctx, recordings, decoding, bells
  const voices = new Map()

  // 预加载只读取本地文件，不播放声音。失败时下次开启声音可重试。
  function preload() {
    return recordings ??= Promise.all([fetchRecording("bell"), fetchRecording("quarter")])
      .catch(() => {
        recordings = null
        return null
      })
  }

  async function loadBells() {
    if (bells) return true
    const files = await preload()
    if (!files) return false
    // 开始模拟和声音授权可能同时请求解码，共用同一个任务。
    decoding ??= Promise.all(files.map(file => ctx.decodeAudioData(file.slice(0))))
    try {
      const [bell, quarter] = await decoding
      bells = { bell, quarter }
      return true
    } catch {
      recordings = decoding = null
      return false
    }
  }

  async function unlock() {
    let timer
    try {
      if (!ctx || ctx.state === 'closed') {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
        if (!Audio) return false
        ctx = new Audio()
      }
      if (ctx.state !== 'running') {
        // 自动播放受限时，resume() 可能一直处于待定状态。
        await Promise.race([
          ctx.resume(),
          new Promise(resolve => { timer = setTimeout(resolve, 800) }),
        ])
      }
      return ctx.state === 'running'
    } catch {
      return false
    } finally {
      clearTimeout(timer)
      if (ctx && ctx.state !== 'running') stop()
    }
  }

  function bell(sound, start) {
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    source.buffer = bells[sound]
    gain.gain.value = sound === "quarter" ? .56 : .78
    source.connect(gain)
    gain.connect(ctx.destination)
    source.onended = () => {
      voices.delete(source)
      source.disconnect()
      gain.disconnect()
    }
    source.start(start)
    voices.set(source, { gain, start })
  }

  function stop() {
    for (const [source, { gain, start }] of voices) {
      const now = source.context.currentTime
      if (start >= now || source.context.state !== 'running') {
        source.stop(now)
      } else {
        gain.gain.setValueAtTime(gain.gain.value, now)
        gain.gain.linearRampToValueAtTime(0, now + 0.018)
        source.stop(now + 0.018)
      }
    }
    voices.clear()
  }

  return {
    preload,
    unlock,
    loadBells,
    preview() {
      if (bells && ctx?.state === "running") bell("bell", ctx.currentTime)
    },
    // 钟声锚定同一个音频时钟，绘制和定时器抖动不累加到下一响。
    schedule(midnight, tolerance = 0) {
      if (!bells || ctx?.state !== "running") return
      const clock = ctx.currentTime
      const elapsed = Date.now() - midnight
      for (const { at, sound } of bellSchedule) {
        if (at < elapsed - tolerance) continue
        bell(sound, clock + Math.max(0, at - elapsed) / 1000)
      }
    },
    stop,
  }
}
