import assert from "node:assert/strict"
import test from "node:test"
import { nextMidnight, systemZone, zonedTime } from "../src/ritual/time.js"
import { cities, locationFor, locationName, readZone } from "../src/zones/zones.js"

const madrid = "Europe/Madrid"
const beijing = "Asia/Shanghai"
const midnight = Date.parse("2026-12-31T23:00:00Z")

test("默认使用系统时区；马德里本土跨年时北京为 1 月 1 日早上 7 点", () => {
  const local = Intl.DateTimeFormat().resolvedOptions().timeZone
  assert.equal(systemZone(), local)
  assert.deepEqual(zonedTime(midnight), zonedTime(midnight, local))
  assert.equal(nextMidnight(midnight), nextMidnight(midnight, local))
  assert.equal(zonedTime(midnight, beijing).clock, "07:00:00")
  assert.equal(zonedTime(midnight, beijing).date, "2027-01-01")
})

test("北京和马德里排在前两位，其余城市按跨年先后排列，默认跟随本机", () => {
  assert.deepEqual(cities.map(entry => entry.city),
    ["北京", "马德里", "悉尼", "东京", "曼谷", "伦敦", "纽约", "洛杉矶"])
  const midnights = cities.slice(2).map(({ zone }) => nextMidnight(Date.UTC(2026, 11, 30), zone))
  assert.ok(midnights.every((time, i) => i === 0 || time > midnights[i - 1]))
  assert.equal(locationFor(null).zone, systemZone())
  assert.equal(locationFor(beijing).city, "北京")
  assert.equal(locationFor(madrid).city, "马德里")
})

test("时区名称统一显示国家和城市，未收录的系统时区仅显示本地名称", () => {
  assert.equal(locationName(locationFor(beijing)), "中国北京")
  assert.equal(locationName(locationFor(madrid)), "西班牙马德里")
  assert.equal(locationName(locationFor("UTC")), "UTC")
  assert.equal(locationName(locationFor("Asia/Kathmandu")), "本地时间")
})

test("保留原列表内的城市选择，其他旧选项回退到跟随系统", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage")
  let saved = madrid
  try {
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: () => saved } })
    assert.equal(readZone(), madrid)
    for (saved of ["America/Chicago", "America/Denver", "America/Anchorage", "Pacific/Honolulu", "Atlantic/Canary"]) {
      assert.equal(readZone(), null)
    }
  } finally {
    if (original) Object.defineProperty(globalThis, "localStorage", original)
    else delete globalThis.localStorage
  }
})

test("系统时区支持非整小时的时差", () => {
  const now = Date.UTC(2026, 6, 1)
  assert.equal(nextMidnight(now, "Pacific/Chatham"), Date.parse("2026-12-31T10:15:00Z"))
  assert.equal(nextMidnight(now, "Asia/Kathmandu"), Date.parse("2026-12-31T18:15:00Z"))
})
