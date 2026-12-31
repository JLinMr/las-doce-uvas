import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"
import { bellSchedule } from "../src/audio/sound.js"

test("钟声排程只有四声准备铃与十二声正式钟响，吃葡萄不发声", () => {
  assert.deepEqual(bellSchedule.map(event => event.sound), [
    ...Array(4).fill("quarter"), ...Array(12).fill("bell"),
  ])
})

test("准备铃和大钟使用两段不同的三秒实录，附有署名和许可", async () => {
  const audio = new URL("../public/audio/", import.meta.url)
  const credits = await readFile(new URL("credits.txt", audio), "utf8")
  assert.match(credits, /Pete w\. View/)
  assert.ok(credits.includes("https://creativecommons.org/licenses/by-sa/4.0/"))
  const samples = []
  for (const sound of ["quarter", "bell"]) {
    const name = `samariter-${sound}.wav`
    assert.ok(credits.includes(name))
    const wav = await readFile(new URL(name, audio))
    assert.equal(wav.toString("ascii", 8, 12), "WAVE")
    assert.equal(wav.readUInt16LE(22), 1)
    assert.equal(wav.readUInt32LE(24), 24000)
    assert.equal(wav.readUInt16LE(34), 16)
    const pcm = wav.subarray(wav.indexOf("data") + 8)
    assert.equal(pcm.length, 3 * 24000 * 2)
    assert.ok(pcm.some(value => value !== 0))
    samples.push(pcm)
  }
  assert.ok(!samples[0].equals(samples[1]))
})
