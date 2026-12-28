import { useState } from 'react'
import { cx } from './ui'

export function Card({ title, aside, children, className, bodyClass }) {
  return (
    <section className={cx('panel rounded-2xl flex flex-col min-w-0', className)}>
      {(title || aside) && (
        <div className="flex items-center gap-2 px-4 sm:px-5 pt-4">
          <h2 className="text-[14px] font-semibold tracking-tight">{title}</h2>
          <div className="flex-1" />
          {aside}
        </div>
      )}
      <div className={cx('px-4 sm:px-5 pb-4 pt-3 flex-1 min-h-0', bodyClass)}>{children}</div>
    </section>
  )
}

export function Stat({ label, value, sub, tone, icon: Icon, children }) {
  return (
    <section className="panel rounded-2xl px-4 py-3.5 min-w-0">
      <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink-2">
        {Icon && <Icon size={14} className={tone === 'danger' ? 'text-danger' : 'text-brand'} />}{label}
      </div>
      <div className={cx('mt-1 text-[28px] leading-none font-semibold tracking-tight tabular-nums', tone === 'danger' && 'text-danger')}>{value}</div>
      {sub && <div className="mt-1.5 text-[12.5px] text-muted truncate">{sub}</div>}
      {children}
    </section>
  )
}

export function Legend({ items }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-ink-2">
      {items.map(([label, color, n]) => (
        <span key={label} className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px]" style={{ background: color }} />{label}
          {n != null && <span className="tabular-nums text-muted">{n}</span>}
        </span>
      ))}
    </div>
  )
}

// horizontal stacked bar; segments separated by 2px surface gaps
export function StackBar({ parts, total, height = 10, title }) {
  const sum = parts.reduce((s, p) => s + p.value, 0)
  const scale = total || sum || 1
  return (
    <div className="flex gap-[2px] w-full" style={{ height }} title={title}>
      {parts.filter((p) => p.value > 0).map((p, i, arr) => (
        <span key={p.key} title={p.title}
          className={cx(i === 0 && 'rounded-l-[4px]', i === arr.length - 1 && sum >= scale && 'rounded-r-[4px]', i === arr.length - 1 && sum < scale && 'rounded-r-[4px]')}
          style={{ width: `${(p.value / scale) * 100}%`, background: p.color, minWidth: 3 }} />
      ))}
      {sum < scale && <span className="flex-1" />}
    </div>
  )
}

// single-series column chart with a hover tooltip; days = [{ key, label, value, tip }]
export function Columns({ days, color, height = 132, unit = '' }) {
  const [hover, setHover] = useState(null)
  const max = Math.max(1, ...days.map((d) => d.value))
  const top = Math.max(2, Math.ceil(max / 2) * 2)
  return (
    <div className="relative select-none" onMouseLeave={() => setHover(null)}>
      <div className="relative" style={{ height }}>
        {[top, top / 2].map((v) => (
          <div key={v} className="absolute inset-x-0 flex items-center gap-2" style={{ bottom: `${(v / top) * 100}%` }}>
            <span className="w-4 -mr-1 text-right text-[10.5px] text-muted tabular-nums translate-y-[-1px]">{v}</span>
            <span className="flex-1 h-px bg-line" />
          </div>
        ))}
        <div className="absolute left-5 right-0 bottom-0 h-px bg-line-strong" />
        <div className="absolute left-5 right-0 inset-y-0 flex items-end">
          {days.map((d, i) => (
            <div key={d.key} className="relative flex-1 h-full flex items-end justify-center cursor-default"
              onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} aria-label={d.tip}>
              {hover === i && <span className="absolute inset-x-0.5 inset-y-0 rounded-md bg-brand/6" />}
              <span className="relative w-full max-w-6 rounded-t-[4px] transition-[height] duration-300"
                style={{ height: d.value ? `${(d.value / top) * 100}%` : 0, background: color, opacity: hover == null || hover === i ? 1 : 0.55 }} />
              {hover === i && (
                <span className={cx('absolute z-10 top-0 -translate-y-[calc(100%+4px)] pointer-events-none px-2 py-1 rounded-md bg-ink text-white text-[11.5px] whitespace-nowrap shadow-lg',
                  i < 2 ? 'left-0' : i > days.length - 3 ? 'right-0' : 'left-1/2 -translate-x-1/2')}>{d.tip}</span>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="ml-5 mt-1.5 flex text-[10.5px] text-muted tabular-nums">
        {days.map((d, i) => (
          <span key={d.key} className={cx('flex-1 text-center truncate', hover === i && 'text-ink font-medium')}>{d.label}</span>
        ))}
      </div>
      {unit && <span className="sr-only">{unit}</span>}
    </div>
  )
}
