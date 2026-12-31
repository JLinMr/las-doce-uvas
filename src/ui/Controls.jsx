import { useLayoutEffect, useRef } from "react"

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
    const element = dialog.current
    if (open) element.showModal()
    else element.close()
  }, [open])
  return <dialog ref={dialog} className="panel m-auto" id={id} aria-labelledby={id + "-title"}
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
}
