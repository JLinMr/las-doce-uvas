import assert from "node:assert/strict"
import test from "node:test"
import { durationParts, nextMidnight, ringState, zonedTime } from "../src/ritual/time.js"

const midnightUTC = {
  "Australia/Sydney": "2026-12-31T13:00:00Z",
  "Asia/Tokyo": "2026-12-31T15:00:00Z",
  "Asia/Shanghai": "2026-12-31T16:00:00Z",
  "Asia/Bangkok": "2026-12-31T17:00:00Z",
  "Europe/Madrid": "2026-12-31T23:00:00Z",
  "Europe/London": "2027-01-01T00:00:00Z",
  "America/New_York": "2027-01-01T05:00:00Z",
  "America/Chicago": "2027-01-01T06:00:00Z",
  "America/Denver": "2027-01-01T07:00:00Z",
  "America/Los_Angeles": "2027-01-01T08:00:00Z",
  "America/Anchorage": "2027-01-01T09:00:00Z",
  "Pacific/Honolulu": "2027-01-01T10:00:00Z",
}

for (const [zone, utc] of Object.entries(midnightUTC)) {
  test(`${zone} 按当地年份计算下一次跨年，夏季与冬季均适用`, () => {
    const midnight = Date.parse(utc)
    assert.equal(nextMidnight(Date.UTC(2026, 6, 1), zone), midnight)
    assert.equal(nextMidnight(midnight - 1, zone), midnight)
    assert.equal(zonedTime(midnight - 1, zone).clock, "23:59:59")
    assert.deepEqual(zonedTime(midnight, zone), {
      year: 2027, month: 1, day: 1, hour: 0, minute: 0, second: 0,
      date: "2027-01-01", clock: "00:00:00",
    })
    const following = nextMidnight(midnight, zone)
    assert.equal(zonedTime(following, zone).date, "2028-01-01")
    assert.equal(zonedTime(following, zone).clock, "00:00:00")
  })
}

test("马德里时间正确处理夏令时跳过和回拨", () => {
  assert.equal(zonedTime(Date.parse("2026-03-29T01:00:00Z"), "Europe/Madrid").clock, "03:00:00")
  assert.equal(zonedTime(Date.parse("2026-10-25T01:00:00Z"), "Europe/Madrid").clock, "02:00:00")
})

test("倒计时向上取整、进位并在零点停止", () => {
  for (const [ms, days, hours, minutes, seconds] of [
    [-1, 0, 0, 0, 0], [0, 0, 0, 0, 0], [1, 0, 0, 0, 1],
    [59001, 0, 0, 1, 0], [3599999, 0, 1, 0, 0],
    [86399999, 1, 0, 0, 0], [90061001, 1, 1, 1, 2],
  ]) {
    assert.deepEqual(durationParts(ms), { days, hours, minutes, seconds })
  }
})

test("十二响按已过时间计算，跨越多响和恢复页面时保持同步", () => {
  assert.deepEqual(ringState(-1), { count: 0, progress: 0, finished: false })
  for (let count = 1; count <= 12; count++) {
    const start = (count - 1) * 3000
    for (const delta of [0, 1500, 2999]) {
      assert.deepEqual(ringState(start + delta), {
        count, progress: delta / 3000, finished: false,
      })
    }
  }
  for (const elapsed of [36000, 36001, 600000]) {
    assert.deepEqual(ringState(elapsed), { count: 12, progress: 1, finished: true })
  }
})
