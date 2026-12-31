import assert from "node:assert/strict"
import test from "node:test"
import { bellSchedule } from "../src/audio/sound.js"
import { leadTime, liveMidnight, ritualState, zonedTime } from "../src/ritual/time.js"

const madrid = "Europe/Madrid"
const midnight = Date.parse("2026-12-31T23:00:00Z")

test("23:59:37 进入准备，前三秒静候第一声准备铃", () => {
  assert.equal(zonedTime(midnight - leadTime, madrid).clock, "23:59:37")
  assert.equal(ritualState(-23001).phase, "idle")
  for (const elapsed of [-23000, -20001]) {
    const state = ritualState(elapsed)
    assert.equal(state.phase, "prepare")
    assert.equal(state.quarter, 0)
    assert.equal(state.count, 0)
  }
})

test("准备铃在 23:59:40、44、48、52 各响一声，第四声后仍显示时钟", () => {
  const tones = bellSchedule.filter(event => event.sound === "quarter")
  assert.deepEqual(tones.map(event => event.at), [-20000, -16000, -12000, -8000])
  for (let i = 0; i < tones.length; i++) {
    assert.equal(ritualState(tones[i].at - 1).quarter, i)
    const state = ritualState(tones[i].at)
    assert.equal(state.phase, "prepare")
    assert.equal(state.quarter, i + 1)
    assert.equal(state.count, 0)
  }
  assert.equal(ritualState(-5001).phase, "prepare")
  assert.equal(ritualState(-5001).quarter, 4)
  assert.equal(ritualState(-5000).quarter, 4)
})

test("倒数 5、4、3、2、1 与第一声的边界准确，零点才吃第一颗", () => {
  for (const seconds of [5, 4, 3, 2, 1]) {
    for (const delta of [0, 999]) {
      const state = ritualState(-1000 * seconds + delta)
      assert.equal(state.phase, "countdown")
      assert.equal(state.seconds, seconds)
      assert.equal(state.count, 0)
    }
  }
  assert.equal(ritualState(0).count, 1)
  assert.equal(ritualState(0).phase, "ring")
})

test("每个正式节拍吃一颗，第 33 秒第十二颗，第 36 秒结束", () => {
  const bell = bellSchedule.filter(event => event.sound === "bell")
  for (let i = 0; i < 12; i++) {
    const start = i * 3000
    assert.equal(bell[i].at, start)
    assert.equal(ritualState(start - 1).count, i)
    assert.equal(ritualState(start).count, i + 1)
    assert.equal(ritualState(start + 2999).phase, "ring")
  }
  assert.equal(ritualState(36000).phase, "done")
  assert.equal(ritualState(36000).count, 12)
})

test("元旦中途进入和后台恢复对齐已响次数，不跳到下一年或重新补吃", () => {
  for (const delay of [-23000, -20000, -1, 0, 14500, 33000, 35999]) {
    const now = midnight + delay
    assert.equal(liveMidnight(now, madrid), midnight)
    assert.equal(ritualState(now - liveMidnight(now, madrid)).count, Math.max(0, 1 + Math.floor(delay / 3000)))
  }
  assert.equal(liveMidnight(midnight + 36000, madrid), Date.parse("2027-12-31T23:00:00Z"))
})
