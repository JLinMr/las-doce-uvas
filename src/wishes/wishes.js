import { blessings } from "../content/wishes.js"
import { totalRings } from "../ritual/time.js"

export { blessings }
export const months = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"]

export function wishFor(wishes, index) {
  return wishes[index]?.trim() || blessings[index]
}

export function readWishes(year) {
  let data
  try {
    data = JSON.parse(localStorage.getItem("uvas-wishes-" + year))
  } catch { /* 存储不可用时，仍可在当前页面写愿望。 */ }
  return Array.from({ length: totalRings }, (_, i) =>
    Array.isArray(data) && typeof data[i] === "string" ? data[i] : "")
}

export function saveWishes(year, values) {
  try {
    const key = "uvas-wishes-" + year
    if (values.some(value => value.trim())) localStorage.setItem(key, JSON.stringify(values))
    else localStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}
