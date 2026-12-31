// 静态夜空只在画面尺寸改变时重绘。另一个画布负责闪烁与跨年烟花。
export function createSky(sky, sparks) {
  const back = sky.getContext("2d")
  const front = sparks.getContext("2d")
  const still = window.matchMedia("(prefers-reduced-motion: reduce)")
  const tau = Math.PI * 2
  const warm = ["#ffd38b", "#ffbd68", "#ffecbe", "#fff7d7", "#e99b55"]
  const blush = ["#bcacff", "#ffbbda", "#fda786", "#fff2c8", "#eea5cb"]
  const lights = []
  const particles = []
  let width, height, frame, last = 0, celebrating = false, nextLaunch = 0

  function dot(ctx, x, y, r, color, alpha) {
    ctx.globalAlpha = alpha
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, tau)
    ctx.fill()
  }

  function glow(ctx, x, y, r, color, alpha) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r)
    grad.addColorStop(0, color)
    grad.addColorStop(.27, color + "66")
    grad.addColorStop(1, color + "00")
    ctx.globalAlpha = alpha
    ctx.fillStyle = grad
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }

  function star(ctx, x, y, size, color, opacity) {
    ctx.globalAlpha = opacity
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(x, y - size)
    ctx.quadraticCurveTo(x + .1 * size, y, x + size * .71, y)
    ctx.quadraticCurveTo(x + .1 * size, y, x, y + size)
    ctx.quadraticCurveTo(x - .1 * size, y, x - size * .71, y)
    ctx.quadraticCurveTo(x - .1 * size, y, x, y - size)
    ctx.fill()
  }

  function paint() {
    let seed = 971
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
    const pick = colors => colors[Math.floor(rand() * colors.length)]
    width = sky.clientWidth
    height = sky.clientHeight
    // 移动端高 DPR 画布每帧重绘成本很高，适当降低内部像素密度仍保持清晰度。
    const ratio = Math.min(width < 700 ? 1.25 : 2, window.devicePixelRatio || 1)
    for (const ctx of [back, front]) {
      ctx.canvas.width = Math.round(width * ratio)
      ctx.canvas.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.globalCompositeOperation = "lighter"
    }
    lights.length = 0
    const small = width < 700
    // 夜空的远处群星和近处四芒星。
    for (let i = 0; i < width * height / 1950; i++) {
      const x = rand() * width, y = rand() * height * .89
      const s = Math.pow(rand(), 4)
      const color = rand() < .56 ? "#ffda90" : "#dde6ff"
      const a = .22 + rand() * .48
      dot(back, x, y, .3 + s * 1.05, color, a)
      if (s > .58) {
        glow(back, x, y, 3 + s * 5, color, a * .32)
        if (s > .81) star(back, x, y, s * 5.7, color, a * .9)
        lights.push([x, y, color, s * 1.4, rand() * 5])
      }
    }

    function flower(cx, cy, size, colors, strength) {
      const x = width * cx, y = height * cy
      const scale = Math.max(.45, size / 170)
      glow(back, x, y, size * 1.6, colors[1], .103 * strength)
      glow(back, x, y, size * .56, colors[0], .14 * strength)
      glow(back, x, y, size * .13, colors[3], .31 * strength)
      // 每束烟花由不同长度、下坠和弯曲程度的火花组成。
      for (let i = 0; i < 132; i++) {
        const angle = i * 2.39996 + rand() * .06
        const length = size * (.22 + Math.sqrt(rand()) * .8)
        const vx = Math.cos(angle) * length, vy = Math.sin(angle) * length * .94
        const bend = size * (rand() - .5) * .17
        const fall = (.10 + rand() * .23) * size
        const color = pick(colors)
        const a = (.3 + rand() * .66) * strength
        const start = .03 + rand() * .46
        let lastX, lastY
        for (let j = 0; j <= 28; j++) {
          const t = start + (1 - start) * j / 28
          const px = x + vx * t + bend * t * t
          const py = y + vy * t + fall * t * t * t
          const light = Math.pow(j / 28, 1.25)
          if (j > 0) {
            back.strokeStyle = color
            back.lineWidth = scale * (.58 + rand() * .97)
            back.globalAlpha = a * (.13 + .86 * light) * (.55 + rand() * .45)
            back.beginPath()
            back.moveTo(lastX, lastY)
            back.lineTo(px, py)
            back.stroke()
          }
          lastX = px
          lastY = py
          if (j === 28 || rand() < .23) {
            dot(back, px, py, scale * (.33 + rand() * .8), color, a * (.15 + .79 * light))
          }
          if (j >= 20 && rand() < .25) {
            dot(back, px + (rand() - .5) * 12, py + (rand() - .5) * 10, scale * .77, color, a * .71)
          }
        }
        glow(back, lastX, lastY, 6.5 * scale, color, .47 * a)
        if (i % 6 === 0) lights.push([lastX, lastY, color, scale * 1.15, rand() * 5])
      }
    }
    const r = Math.min(width, height * 1.85)
    if (small) {
      flower(.04, .29, r * .23, warm, .92)
      flower(.98, .33, r * .19, blush, .95)
      flower(.88, .69, r * .12, warm, .9)
    } else {
      flower(.168, .291, r * .115, warm, .95)
      flower(.066, .505, r * .058, blush, .74)
      flower(.83, .355, r * .132, blush, .9)
      flower(.72, .203, r * .055, warm, .83)
      flower(.935, .575, r * .049, warm, .69)
    }
  }

  function burst(x, y, radius, colors, count) {
    if (still.matches) return
    const now = performance.now()
    for (let i = 0; i < count; i++) {
      const a = Math.random() * tau
      const r = radius * (.3 + .7 * Math.sqrt(Math.random()))
      particles.push({
        x, y, vx: Math.cos(a) * r, vy: Math.sin(a) * r,
        color: colors[i % colors.length], start: now, radius,
        duration: (.52 + Math.random() * .65) * 1580,
        size: .65 + Math.random() * 1.28, star: i % 7 === 0,
      })
    }
  }

  function animate(time) {
    if (still.matches) return
    frame = requestAnimationFrame(animate)
    if (time < last + (particles.length ? 14 : 50)) return
    last = time
    front.clearRect(0, 0, width, height)
    for (const [x, y, color, size, phase] of lights) {
      const level = Math.max(0, Math.sin(time * (.001 + .00027 * phase) + 10 * phase)) ** 7
      if (level < .03) continue
      star(front, x, y, size * 4.8, color, level * .84)
      dot(front, x, y, size, color, level)
    }
    if (celebrating && time >= nextLaunch) {
      const side = Math.random() > .5 ? .18 : .82
      const x = side + (Math.random() - .5) * .25
      burst(width * x, height * (.15 + .48 * Math.random()),
        Math.min(width * .22, height * .32), Math.random() > .5 ? warm : blush, width < 700 ? 72 : 110)
      nextLaunch = time + 365 + Math.random() * 300
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      const t = Math.max(0, (time - p.start) / p.duration)
      if (t > 1) {
        particles.splice(i, 1)
        continue
      }
      const distance = 1 - (1 - t) ** 3
      const x = p.x + p.vx * distance
      const y = p.y + p.vy * distance + p.radius * .47 * t * t
      const alpha = 1 - t ** 2
      if (p.star) star(front, x, y, p.size * 4, p.color, alpha)
      else dot(front, x, y, p.size, p.color, alpha)
      if (t < .68) {
        front.globalAlpha = .5 * alpha
        front.strokeStyle = p.color
        front.lineWidth = p.size * .8
        front.beginPath()
        front.moveTo(x, y)
        const tail = .16 * (1 - t) ** 2
        front.lineTo(x - p.vx * tail, y - p.vy * tail - p.radius * .028 * t)
        front.stroke()
      }
    }
  }

  function refreshMotion() {
    cancelAnimationFrame(frame)
    front.clearRect(0, 0, width, height)
    if (!still.matches && !document.hidden) frame = requestAnimationFrame(animate)
  }
  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(paint) : null
  if (observer) observer.observe(sky)
  else {
    paint()
    window.addEventListener("resize", paint)
  }
  if (still.addEventListener) still.addEventListener("change", refreshMotion)
  else still.addListener(refreshMotion)
  document.addEventListener("visibilitychange", refreshMotion)
  refreshMotion()

  return {
    celebrate() {
      celebrating = true
      nextLaunch = 0
    },
    reset() {
      particles.length = 0
      celebrating = false
    },
    destroy() {
      cancelAnimationFrame(frame)
      if (observer) observer.disconnect()
      else window.removeEventListener("resize", paint)
      if (still.removeEventListener) still.removeEventListener("change", refreshMotion)
      else still.removeListener(refreshMotion)
      document.removeEventListener("visibilitychange", refreshMotion)
    },
  }
}
