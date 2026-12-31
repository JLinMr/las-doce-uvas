import { useMemo, useState } from "react"
import { readWishes, saveWishes } from "./wishes.js"

export function useWishes(year) {
  const initial = useMemo(() => readWishes(year), [year])
  // 切换城市可能跨过元旦。即使浏览器禁止存储，各年的草稿也可在当前页面分别保留。
  const [drafts, setDrafts] = useState({})
  const { wishes = initial, stored = true } = drafts[year] ?? {}

  function editWish(index, value) {
    const updated = wishes.with(index, value)
    const draft = { wishes: updated, stored: saveWishes(year, updated) }
    setDrafts(current => ({ ...current, [year]: draft }))
  }

  return { wishes, stored, editWish }
}
