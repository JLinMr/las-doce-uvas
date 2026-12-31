import { Modal } from "../ui/Controls.jsx"
import { blessings } from "./wishes.js"

export function WishEditor({ open, year, wishes, stored, onEdit, onClose }) {
  return <Modal id="wish-editor" title={`写给 ${year} 年的自己`} open={open} onClose={onClose}>
    <p className="text-center text-balance">每个月都可以许个愿。留空的月份，也有祝福等你。</p>
    <div className="wish-list my-5 grid gap-2">
      {wishes.map((value, i) => <label key={i} className="flex items-center gap-3">
        <span className="w-10 shrink-0 text-right text-gold tabular-nums">{i + 1} 月</span>
        <input type="text" value={value} autoComplete="off"
          placeholder={blessings[i]} onChange={e => onEdit(i, e.target.value)} />
      </label>)}
    </div>
    <p className="text-center text-sm" role="status">{stored ? "自动保存在当前浏览器" : "无法保存，刷新后会丢失"}</p>
    <button className="action primary mt-4 w-full font-semibold" onClick={onClose}>完成</button>
  </Modal>
}
