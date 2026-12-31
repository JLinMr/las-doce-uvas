export const eatDuration = 880
// bite-cut 在 26% 之后才咬进果肉。再往前用负延迟会停在半颗上。
export const fullGrapeUntil = Math.floor(eatDuration * 0.26)

// 这一响已经开始时，对齐动画进度。落到咬开之后则从头播放，避免只看见半颗。
export function eatDelay(elapsed) {
  const late = Math.max(0, Math.round(Number(elapsed) || 0))
  if (late === 0 || late >= fullGrapeUntil) return "0ms"
  return `-${late}ms`
}
