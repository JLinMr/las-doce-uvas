import assert from "node:assert/strict"
import test from "node:test"
import { totalRings } from "../src/ritual/time.js"
import { blessings, months, readWishes, saveWishes, wishFor } from "../src/wishes/wishes.js"

test("预览与钟响共用完整的长愿望，未填写时按月份送祝福", () => {
  const full = "平安喜乐心想事成".repeat(10)
  assert.ok(full.length > 24)
  assert.equal(wishFor([full], 0), full)
  assert.equal(wishFor(["  新年快乐  "], 0), "新年快乐")
  assert.equal(wishFor([full, "  "], 1), blessings[1])
  assert.equal(wishFor([], 11), blessings[11])
})

test("十二个月各有一句不同的祝福，预览与正式钟声按相同顺序取用", () => {
  assert.equal(months.length, totalRings)
  assert.equal(blessings.length, totalRings)
  assert.equal(new Set(blessings).size, totalRings)
  for (const [i, text] of blessings.entries()) {
    assert.ok(text.trim())
    assert.equal(wishFor([], i), text)
  }
})

test("沿用原来的愿望存储键，清空一个年份不影响其他年份", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage")
  const full = "平安喜乐心想事成".repeat(10)
  const data = new Map([["uvas-wishes-2027", JSON.stringify([full])]])
  try {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: key => data.get(key) ?? null,
        setItem: (key, value) => data.set(key, value),
        removeItem: key => data.delete(key),
      },
    })
    const wishes = readWishes(2027)
    assert.equal(wishes.length, totalRings)
    assert.equal(wishes[0], full)
    assert.equal(saveWishes(2028, readWishes(2028).with(11, "平安喜乐")), true)
    assert.equal(saveWishes(2027, wishes.with(0, " ")), true)
    assert.equal(data.has("uvas-wishes-2027"), false)
    assert.equal(readWishes(2028)[11], "平安喜乐")
  } finally {
    if (original) Object.defineProperty(globalThis, "localStorage", original)
    else delete globalThis.localStorage
  }
})
