import { systemZone } from "../ritual/time.js"

// 北京、马德里置顶，其余城市按迎来元旦的先后排列。
export const cities = [
  { zone: "Asia/Shanghai", country: "中国", city: "北京" },
  { zone: "Europe/Madrid", country: "西班牙", city: "马德里" },
  { zone: "Australia/Sydney", country: "澳大利亚", city: "悉尼" },
  { zone: "Asia/Tokyo", country: "日本", city: "东京" },
  { zone: "Asia/Bangkok", country: "泰国", city: "曼谷" },
  { zone: "Europe/London", country: "英国", city: "伦敦" },
  { zone: "America/New_York", country: "美国", city: "纽约" },
  { zone: "America/Los_Angeles", country: "美国", city: "洛杉矶" },
]

export function locationFor(selection) {
  const zone = selection || systemZone()
  return cities.find(city => city.zone === zone) ?? { zone, city: zone === "UTC" ? "UTC" : "本地时间" }
}

export function locationName({ country = "", city }) {
  return country + city
}

export function readZone() {
  try {
    const saved = localStorage.getItem("uvas-zone")
    // 旧版保存的其他城市自动回到设备时区。
    return cities.some(city => city.zone === saved) ? saved : null
  } catch {
    return null
  }
}

export function saveZone(selection) {
  try {
    if (selection) localStorage.setItem("uvas-zone", selection)
    else localStorage.removeItem("uvas-zone")
  } catch { /* 仍可在当前页面切换。 */ }
}
