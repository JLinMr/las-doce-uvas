export const systemZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
const clocks = new Map()

export function zonedTime(nowMs = Date.now(), zone = systemZone()) {
  if (!clocks.has(zone)) {
    clocks.set(zone, new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }))
  }
  const parts = {}
  for (const { type, value } of clocks.get(zone).formatToParts(nowMs)) {
    if (type !== "literal") parts[type] = value
  }
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
    clock: `${parts.hour}:${parts.minute}:${parts.second}`,
    date: `${parts.year}-${parts.month}-${parts.day}`,
  }
}

// 用跨年时的时差换算零点，避免在夏令时沿用当下的时差。
export function nextMidnight(nowMs = Date.now(), zone = systemZone()) {
  const target = Date.UTC(zonedTime(nowMs, zone).year + 1, 0, 1)
  // 再按换算后的本地时刻核对一次，兼容元旦附近的时区规则变更。
  let candidate = target
  for (let i = 0; i < 2; i++) {
    const { year, month, day, hour, minute, second } = zonedTime(candidate, zone)
    const difference = target - Date.UTC(year, month - 1, day, hour, minute, second)
    if (!difference) break
    candidate += difference
  }
  return candidate
}

export function durationParts(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor(total / 3600) % 24,
    minutes: Math.floor(total / 60) % 60,
    seconds: total % 60,
  }
}

export const ringInterval = 3000
export const totalRings = 12
export const ritualDuration = totalRings * ringInterval
// 23:59:37 进入准备，静候 3 秒再响铃。第四声结束后进入五秒倒数。
export const leadTime = 23000
export const quarterOffsets = [-20000, -16000, -12000, -8000]
export const countdownTime = 5000

export function liveMidnight(now, zone) {
  // 元旦头 36 秒进入页面，加入当年正在进行的十二响。
  return nextMidnight(now - ritualDuration, zone)
}

// 直接从已过时间还原进度，页面回到前台时不依赖定时器累计次数。
export function ringState(elapsedMs) {
  if (elapsedMs < 0) return { count: 0, progress: 0, finished: false }
  if (elapsedMs >= ritualDuration) {
    return { count: totalRings, progress: 1, finished: true }
  }
  return {
    count: Math.floor(elapsedMs / ringInterval) + 1,
    progress: (elapsedMs % ringInterval) / ringInterval,
    finished: false,
  }
}

// 实时和模拟只改变零点基准。葡萄数始终等于已响的正式钟声数。
export function ritualState(elapsedMs) {
  const beat = ringState(elapsedMs)
  if (elapsedMs >= 0) return { ...beat, phase: beat.finished ? "done" : "ring" }
  if (elapsedMs < -leadTime) return { ...beat, phase: "idle" }
  const seconds = Math.ceil(-elapsedMs / 1000)
  const phase = elapsedMs >= -countdownTime ? "countdown" : "prepare"
  const quarter = quarterOffsets.filter(offset => offset <= elapsedMs).length
  return { ...beat, phase, quarter, seconds }
}
