import { useLayoutEffect, useRef } from "react"

const nativeDialog = typeof HTMLDialogElement !== "undefined" &&
  typeof HTMLDialogElement.prototype.showModal === "function" &&
  typeof HTMLDialogElement.prototype.close === "function"

export function Icon({ name, className = "" }) {
  return <svg className={`icon ${className}`} aria-hidden="true"><use href={"#i-" + name} /></svg>
}

export function Action({ id, icon, children, ...props }) {
  return <button id={id} className={`action ${id} inline-flex items-center justify-center font-semibold`} {...props}>
    <Icon key={icon} name={icon} /><span key={children}>{children}</span>
  </button>
}

export function Modal({ id, title, open, onClose, closable = true, children }) {
  const dialog = useRef(null)
  useLayoutEffect(() => {
    if (!open) return
    const element = dialog.current
    const previous = document.activeElement
    document.documentElement.setAttribute("data-modal-open", "")
    if (nativeDialog) element.showModal()
    else element.querySelector("button").focus({ preventScroll: true })
    return () => {
      document.documentElement.removeAttribute("data-modal-open")
      if (nativeDialog) element.close()
      else previous?.focus({ preventScroll: true })
    }
  }, [open])

  // 没有 showModal 的 WebKit 不会自动限制焦点范围，也不派发 cancel。
  function fallbackKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault()
      onClose()
    }
    if (event.key !== "Tab") return
    const items = [...dialog.current.querySelectorAll("button, input, summary, a[href]")]
      .filter(item => item.getClientRects().length)
    const first = items[0], last = items[items.length - 1]
    if (event.target === (event.shiftKey ? first : last)) {
      event.preventDefault()
      const next = event.shiftKey ? last : first
      next.focus()
    }
  }

  const panel = <dialog ref={dialog} className="panel m-auto" id={id} aria-labelledby={id + "-title"}
    open={nativeDialog ? undefined : open} role={nativeDialog ? undefined : "dialog"} aria-modal="true"
    onCancel={onClose} onClick={event => {
      if (event.target !== dialog.current) return
      const box = dialog.current.getBoundingClientRect()
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) onClose()
    }}>
    {closable && <button aria-label="关闭" className="absolute top-3 right-3 grid size-10 place-items-center rounded-full transition-colors hover:bg-white/10"
      onClick={onClose}><Icon name="close" /></button>}
    <h2 id={id + "-title"} tabIndex={closable ? undefined : -1}
      className="mb-3 text-center text-2xl font-bold outline-none">{title}</h2>
    {children}
  </dialog>
  if (nativeDialog) return panel
  return <div className="modal-backdrop" hidden={!open} onKeyDown={fallbackKeyDown}
    onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    {panel}
  </div>
}
