import assert from "node:assert/strict"
import test from "node:test"
import { eatDelay, eatDuration, fullGrapeUntil } from "../src/ritual/eat.js"

test("还看得到整颗时按已经过去的时间对齐", () => {
  assert.equal(eatDelay(0), "0ms")
  assert.equal(eatDelay(-20), "0ms")
  assert.equal(eatDelay(fullGrapeUntil - 1), `-${fullGrapeUntil - 1}ms`)
})

test("咬开之后从头播放，不再停在半颗或末帧", () => {
  assert.equal(eatDelay(fullGrapeUntil), "0ms")
  assert.equal(eatDelay(eatDuration - 1), "0ms")
  assert.equal(eatDelay(eatDuration), "0ms")
  assert.equal(eatDelay(eatDuration + 400), "0ms")
})
