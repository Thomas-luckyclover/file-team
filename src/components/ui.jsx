import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { GROUP_COLORS, extOf, extStyle, initials, tint } from '../lib/utils'

export const cx = (...a) => a.filter(Boolean).join(' ')

export function Button({ variant = 'default', size = 'md', className, children, ...p }) {
  const base = 'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium whitespace-nowrap transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer select-none'
  const sizes = { sm: 'h-8 px-2.5 text-[13px]', md: 'h-9 px-3.5 text-[13.5px]', lg: 'h-10 px-4 text-sm' }
  const variants = {
    primary: 'bg-brand text-white hover:bg-brand-strong btn-3d',
    default: 'bg-surface text-ink-2 border border-line-strong/80 hover:bg-subtle hover:text-ink shadow-[0_1px_0_rgb(16_32_28/.04)]',
    ghost: 'text-ink-2 hover:text-ink hover:bg-subtle',
    soft: 'bg-brand-soft text-brand-strong hover:bg-[#d3ece5]',
    danger: 'bg-danger text-white hover:brightness-95',
    'danger-ghost': 'text-danger hover:bg-danger-soft',
  }
  return <button className={cx(base, sizes[size], variants[variant], className)} {...p}>{children}</button>
}

export function IconButton({ label, className, children, ...p }) {
  return (
    <button aria-label={label} title={label}
      className={cx('inline-grid place-items-center size-8 shrink-0 rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed', className)} {...p}>
      {children}
    </button>
  )
}

export function Badge({ tone = 'muted', className, children, title }) {
  const tones = {
    muted: 'bg-subtle text-ink-2 ring-line',
    brand: 'bg-brand-soft text-brand-strong ring-[#c7e7de]',
    lock: 'bg-warn-soft text-warn ring-[#f6dfb5]',
    warn: 'bg-warn-soft text-warn ring-[#f6dfb5]',
    danger: 'bg-danger-soft text-danger ring-[#f6cfcd]',
    dark: 'bg-ink text-white ring-ink',
  }
  return <span title={title} className={cx('inline-flex items-center gap-1 rounded-md px-1.5 h-5 text-[11.5px] font-medium ring-1 ring-inset whitespace-nowrap', tones[tone], className)}>{children}</span>
}

export function Spinner({ className }) {
  return <span className={cx('inline-block size-4 rounded-full border-2 border-current border-r-transparent animate-spin motion-reduce:animate-none', className)} />
}

export function Logo({ size = 32, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tf-logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#14917f" />
          <stop offset="1" stopColor="#0a5049" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#tf-logo-bg)" />
      <rect x=".5" y=".5" width="31" height="31" rx="8.5" fill="none" stroke="#fff" strokeOpacity=".18" />
      <path d="M8.5 23V10.2c0-.9 1.1-1.3 1.7-.6L16 16.4l5.8-6.8c.6-.7 1.7-.3 1.7.6V23" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="16" cy="23" r="1.9" fill="#9be7d3" />
    </svg>
  )
}

const AV = { xs: 'size-5 text-[9px]', sm: 'size-6 text-[10px]', md: 'size-8 text-[11.5px]', lg: 'size-10 text-[13px]' }
export function Avatar({ email, name, size = 'sm', className, title }) {
  const t = tint(email || name || '?')
  return (
    <span title={title ?? name} className={cx('inline-grid place-items-center shrink-0 rounded-full font-semibold ring-2 ring-surface select-none', AV[size], className)}
      style={{ background: t.bg, color: t.fg }}>
      {email || name ? initials(name || email) : '?'}
    </span>
  )
}

export function AvatarStack({ people, max = 4, size = 'sm' }) {
  const shown = people.slice(0, max)
  return (
    <span className="flex -space-x-1.5">
      {shown.map((p) => <Avatar key={p.email} email={p.email} name={p.name} size={size} />)}
      {people.length > max && <span className={cx('inline-grid place-items-center rounded-full bg-subtle text-muted font-semibold ring-2 ring-surface', AV[size])}>+{people.length - max}</span>}
    </span>
  )
}

export function FileIcon({ name, size = 'md' }) {
  const ext = extOf(name)
  const s = extStyle(ext)
  const dims = size === 'lg' ? 'w-11 h-12 text-[10.5px]' : 'w-8 h-9 text-[8.5px]'
  return (
    <div className={cx('relative shrink-0 rounded-md grid place-items-center font-bold uppercase tracking-wide', dims)} style={{ background: s.bg, color: s.fg }}>
      <span className="absolute right-0 top-0 size-2 rounded-bl rounded-tr-md" style={{ background: s.fg, opacity: 0.25 }} />
      {(ext || 'file').slice(0, 4)}
    </div>
  )
}

export function Field({ label, hint, children, className }) {
  return (
    <label className={cx('block', className)}>
      <span className="block text-[12.5px] font-medium text-ink-2 mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted mt-1">{hint}</span>}
    </label>
  )
}

// fieldCls has no width or height, so callers can size it without class conflicts
export const fieldCls = 'rounded-lg border border-line-strong bg-surface px-3 text-[14px] text-ink placeholder:text-muted/70 focus:border-brand focus:ring-3 focus:ring-brand/12 outline-none transition disabled:bg-subtle disabled:text-muted'
export const inputCls = 'w-full h-9 ' + fieldCls
export const selectBare = fieldCls + ' pr-8 cursor-pointer disabled:cursor-not-allowed'
export const selectCls = 'w-full h-9 ' + selectBare

export function Segmented({ value, onChange, options, className }) {
  return (
    <div className={cx('inline-flex rounded-lg bg-subtle p-0.5 ring-1 ring-line', className)}>
      {options.map(([v, l]) => (
        <button key={v} type="button" onClick={() => onChange(v)}
          className={cx('h-7 px-2.5 rounded-md text-[12.5px] font-medium cursor-pointer transition-colors', value === v ? 'bg-surface text-ink shadow-[0_1px_2px_rgb(16_32_28/.12)]' : 'text-muted hover:text-ink')}>{l}</button>
      ))}
    </div>
  )
}

export function Modal({ open, onClose, children, width = 'sm:max-w-md', side = false }) {
  useEffect(() => {
    if (!open) return
    const k = (e) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className={cx('fixed inset-0 z-50 bg-[#0b1f1b]/35 backdrop-blur-[2px] anim-fade flex', side ? 'justify-end' : 'items-end sm:items-center justify-center sm:p-4')}
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div role="dialog" aria-modal="true"
        className={cx('bg-surface pop-shadow overflow-y-auto thin-scroll',
          side ? 'h-full w-full sm:max-w-[520px] anim-slide' : cx('w-full rounded-t-2xl sm:rounded-2xl max-h-[92dvh] sm:max-h-[calc(100dvh-32px)] anim-rise sm:anim-pop', width))}>
        {children}
      </div>
    </div>, document.body)
}

export function ModalHeader({ title, subtitle, onClose, children }) {
  return (
    <div className="flex items-start gap-3 px-5 sm:px-6 pt-5 pb-3">
      {children}
      <div className="flex-1 min-w-0">
        <h3 className="text-[16px] font-semibold leading-snug break-words">{title}</h3>
        {subtitle && <p className="text-[13px] text-muted mt-0.5">{subtitle}</p>}
      </div>
      {onClose && <IconButton label="Đóng" onClick={onClose} className="-mr-2 -mt-1"><X size={17} /></IconButton>}
    </div>
  )
}

/* ---------- promise dialogs: prompt / confirm / choose ---------- */
const DialogCtx = createContext(null)
export const useDialog = () => useContext(DialogCtx)

export function DialogProvider({ children }) {
  const [d, setD] = useState(null)
  const open = useCallback((opts) => new Promise((resolve) => setD({ ...opts, resolve })), [])
  const close = (v) => { d?.resolve(v); setD(null) }
  return (
    <DialogCtx.Provider value={open}>
      {children}
      {d && <DialogBody d={d} close={close} />}
    </DialogCtx.Provider>
  )
}

function DialogBody({ d, close }) {
  const [text, setText] = useState(d.value ?? '')
  const [text2, setText2] = useState(d.value2 ?? '')
  const [color, setColor] = useState(d.color ?? GROUP_COLORS[0])
  const ref = useRef(null)
  useEffect(() => { setTimeout(() => { ref.current?.focus(); ref.current?.select() }, 30) }, [])
  const buttons = d.choices || [{ label: 'Hủy', value: null }, { label: d.okText || 'Đồng ý', value: 'ok', variant: d.danger ? 'danger' : 'primary' }]
  const main = buttons.find((b) => b.variant === 'primary' || b.variant === 'danger')
  const done = (v) => close(v === null ? null : { value: v, text: text.trim(), text2: text2.trim(), color })
  return (
    <Modal open onClose={() => close(null)}>
      <form onSubmit={(e) => { e.preventDefault(); if (main) done(main.value) }}>
        <ModalHeader title={d.title} subtitle={d.text} />
        <div className="px-5 sm:px-6 space-y-4">
          {d.input && <Field label={d.input} hint={d.hint}><input ref={ref} className={inputCls} value={text} maxLength={120} placeholder={d.placeholder} onChange={(e) => setText(e.target.value)} /></Field>}
          {d.input2 && <Field label={d.input2} hint={d.hint2}><input className={inputCls} value={text2} maxLength={d.max2 || 120} placeholder={d.placeholder2} onChange={(e) => setText2(d.upper2 ? e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') : e.target.value)} /></Field>}
          {d.colors && (
            <div>
              <span className="block text-[12.5px] font-medium text-ink-2 mb-2">Màu</span>
              <div className="flex flex-wrap gap-2">
                {GROUP_COLORS.map((c) => (
                  <button type="button" key={c} aria-label={'Màu ' + c} onClick={() => setColor(c)}
                    className={cx('size-7 rounded-full border-[3px] border-surface cursor-pointer transition-transform hover:scale-110', c === color ? 'ring-2 ring-ink' : 'ring-1 ring-line')} style={{ background: c }} />
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="flex flex-wrap justify-end gap-2 px-5 sm:px-6 py-5">
          {buttons.map((b, i) => (
            <Button key={i} type={b === main ? 'submit' : 'button'} variant={b.variant || 'default'} onClick={b === main ? undefined : () => done(b.value)}>{b.label}</Button>
          ))}
        </div>
      </form>
    </Modal>
  )
}

/* ---------- dropdown menu ---------- */
export function Menu({ trigger, items, align = 'end' }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState(null)
  const btn = useRef(null), box = useRef(null)
  useLayoutEffect(() => {
    if (!open || !btn.current || !box.current) return
    const r = btn.current.getBoundingClientRect(), w = box.current.offsetWidth, h = box.current.offsetHeight
    let left = align === 'end' ? r.right - w : r.left
    left = Math.max(8, Math.min(left, innerWidth - w - 8))
    let top = r.bottom + 6
    if (top + h > innerHeight - 8) top = Math.max(8, r.top - h - 6)
    setPos({ left, top })
  }, [open, align])
  useEffect(() => {
    if (!open) return
    const off = (e) => { if (!box.current?.contains(e.target) && !btn.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', off); document.addEventListener('keydown', esc); window.addEventListener('resize', () => setOpen(false), { once: true })
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc) }
  }, [open])
  const list = items.filter(Boolean)
  if (!list.some((it) => it !== '-')) return null
  return (
    <>
      <span ref={btn} onClick={(e) => { e.stopPropagation(); setPos(null); setOpen((o) => !o) }} className="inline-flex">{trigger}</span>
      {open && createPortal(
        <div ref={box} role="menu" className="fixed z-[60] min-w-52 rounded-xl border border-line bg-surface p-1 pop-shadow anim-pop"
          style={pos ? { left: pos.left, top: pos.top } : { left: -9999, top: -9999 }}>
          {list.map((it, i) => it === '-' ? <div key={i} className="my-1 border-t border-line" /> : (
            <button key={i} role="menuitem" disabled={it.disabled} title={it.hint}
              onClick={(e) => { e.stopPropagation(); setOpen(false); it.onClick() }}
              className={cx('flex w-full items-center gap-2.5 rounded-lg px-2.5 h-8 text-left text-[13px] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',
                it.danger ? 'text-danger hover:bg-danger-soft' : 'text-ink hover:bg-subtle')}>
              {it.icon && <it.icon size={15} className={it.danger ? '' : 'text-muted'} />}{it.label}
            </button>
          ))}
        </div>, document.body)}
    </>
  )
}

export function Empty({ icon: Icon, title, text, action }) {
  return (
    <div className="text-center max-w-sm mx-auto py-10 px-4">
      {Icon && <div className="mx-auto size-12 rounded-xl bg-brand-soft text-brand grid place-items-center mb-3"><Icon size={22} /></div>}
      <h3 className="text-[15px] font-semibold">{title}</h3>
      {text && <p className="text-[13px] text-muted mt-1 leading-relaxed">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
