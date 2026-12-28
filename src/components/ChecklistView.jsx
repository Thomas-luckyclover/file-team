import { Fragment, useMemo, useState } from 'react'
import { CheckCircle2, ChevronLeft, ChevronRight, CornerUpLeft, Plus } from 'lucide-react'
import { DIFFICULTY, DIFF } from '../lib/rules'
import { addDays, fmtDay, todayStr, weekStart, weekday } from '../lib/utils'
import { STATUSES, DueChip, isOverdue } from './TasksView'
import { Avatar, Button, IconButton, Segmented, cx, selectCls } from './ui'

const DIFF_STYLE = {
  easy: 'bg-[#e7f8f0] text-[#065f46]',
  medium: 'bg-[#bdeedb] text-[#065f46]',
  complex: 'bg-[#34b88a] text-white',
  very_complex: 'bg-[#065f46] text-white',
}

export function DiffPill({ d, className }) {
  const x = DIFF[d]
  if (!x) return null
  return (
    <span className={cx('inline-flex items-center gap-1 h-5 px-1.5 rounded-md text-[11.5px] font-semibold whitespace-nowrap', DIFF_STYLE[d], className)} title={`${x.label}, ${x.points} điểm`}>
      {x.label}<span className="opacity-75 tabular-nums">· {x.points}</span>
    </span>
  )
}

export default function ChecklistView({ project, tasks, people, me, perm, isAdmin, nameOf, who, onOpen, onCreate, onStatus, onApprove, onReturn }) {
  const S = Object.fromEntries(STATUSES.map((s) => [s.id, s]))
  const [scope, setScope] = useState('week')
  const [week, setWeek] = useState(() => weekStart(todayStr()))
  const [adding, setAdding] = useState(null)
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(week, i)), [week])
  const end = days[6]

  const shown = useMemo(() => tasks.filter((t) => who === 'all' || t.assignee === who)
    .filter((t) => scope === 'all' || (t.due_date && t.due_date >= week && t.due_date <= end))
    .sort((a, b) => (a.due_date || '9').localeCompare(b.due_date || '9') || a.number - b.number), [tasks, who, scope, week, end])

  const sections = scope === 'week'
    ? days.map((d) => ({ key: d, day: d, rows: shown.filter((t) => t.due_date === d) }))
    : [{ key: 'all', rows: shown }]

  const approved = shown.filter((t) => t.status === 'done')
  const pts = (list) => list.reduce((s, t) => s + (DIFF[t.difficulty]?.points || 0), 0)
  const canApprove = (t) => perm.manage && t.status === 'review' && (t.assignee !== me || isAdmin)
  const today = todayStr()
  const cols = 9

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented value={scope} onChange={setScope} options={[['week', 'Theo tuần'], ['all', 'Tất cả']]} className="bg-white" />
        {scope === 'week' && (
          <div className="flex items-center gap-1 rounded-lg bg-white ring-1 ring-line pl-1 pr-1 h-8">
            <IconButton label="Tuần trước" className="size-6" onClick={() => setWeek(addDays(week, -7))}><ChevronLeft size={16} /></IconButton>
            <span className="text-[13px] font-medium tabular-nums px-1 whitespace-nowrap">{fmtDay(week)} – {fmtDay(end)}</span>
            <IconButton label="Tuần sau" className="size-6" onClick={() => setWeek(addDays(week, 7))}><ChevronRight size={16} /></IconButton>
          </div>
        )}
        {scope === 'week' && week !== weekStart(today) && <Button size="sm" variant="ghost" onClick={() => setWeek(weekStart(today))}>Tuần này</Button>}
        <div className="flex-1" />
        <span className="text-[12.5px] text-ink-2 tabular-nums">
          {shown.length} việc · đã duyệt {approved.length} · <b className="font-semibold">{pts(approved)}</b>/{pts(shown)} điểm
        </span>
      </div>

      <div className="panel rounded-2xl flex-1 min-h-0 overflow-auto thin-scroll">
        <table className="w-full min-w-[920px] text-[13px] border-separate border-spacing-0">
          <thead className="sticky top-0 z-10 bg-surface">
            <tr className="text-[11.5px] text-muted text-left">
              {['Mã', 'Việc', 'Người làm', 'Người giao', 'Độ khó', 'Hạn', 'Trạng thái', 'Người duyệt', 'Điểm'].map((h, i) => (
                <th key={h} className={cx('font-medium px-3 py-2.5 border-b border-line-strong whitespace-nowrap', i === 8 && 'text-right', i === 0 && 'pl-4 w-16')}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sections.map((sec) => (
              <Fragment key={sec.key}>
                {sec.day && (
                  <tr>
                    <td colSpan={cols} className={cx('px-4 py-1.5 border-b border-line bg-subtle text-[12px] font-semibold', sec.day === today ? 'text-brand-strong' : 'text-ink-2')}>
                      <span className="inline-flex items-center gap-2">
                        {weekday(sec.day)} {fmtDay(sec.day)}{sec.day === today && <span className="text-[11px] font-medium rounded bg-brand text-white px-1.5">Hôm nay</span>}
                        <span className="font-normal text-muted tabular-nums">{sec.rows.length ? `${sec.rows.length} task` : ''}</span>
                        {perm.manage && adding !== sec.day && (
                          <button onClick={() => setAdding(sec.day)} className="inline-flex items-center gap-0.5 font-medium text-brand hover:text-brand-strong cursor-pointer"><Plus size={13} />Thêm việc</button>
                        )}
                      </span>
                    </td>
                  </tr>
                )}
                {sec.rows.map((t) => (
                  <tr key={t.id} onClick={() => onOpen(t)} className={cx('cursor-pointer hover:bg-brand-soft/30', isOverdue(t) && 'bg-danger-soft/40')}>
                    <Td className="pl-4 font-semibold text-ink-2/80 tabular-nums whitespace-nowrap">{project.code}-{t.number}</Td>
                    <Td className="max-w-[320px]">
                      <span className={cx('line-clamp-2 font-medium', t.status === 'done' && 'text-ink-2')}>{t.title}</span>
                      {t.review_note && t.status !== 'done' && <span className="flex items-center gap-1 mt-0.5 text-[11.5px] text-warn"><CornerUpLeft size={11} />Cần sửa lại</span>}
                    </Td>
                    <Td>{t.assignee ? <span className="flex items-center gap-1.5 whitespace-nowrap"><Avatar email={t.assignee} name={nameOf(t.assignee)} size="xs" />{nameOf(t.assignee)}{t.assignee === me && <span className="text-muted">(bạn)</span>}</span> : <span className="text-muted">Chưa giao</span>}</Td>
                    <Td className="text-ink-2 whitespace-nowrap">{nameOf(t.created_by)}</Td>
                    <Td><DiffPill d={t.difficulty} /></Td>
                    <Td>{t.due_date ? <DueChip t={t} /> : <span className="text-muted">-</span>}</Td>
                    <Td onClick={(e) => e.stopPropagation()}>
                      {t.status !== 'done' && (perm.manage || t.assignee === me) ? (
                        <select value={t.status} onChange={(e) => onStatus(t, e.target.value)} aria-label="Trạng thái"
                          className={cx(selectCls, 'h-7 w-[118px] text-[12.5px] font-medium pl-2')} style={{ color: S[t.status].color }}>
                          {STATUSES.filter((s) => s.id !== 'done').map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                        </select>
                      ) : <StatusPill s={S[t.status]} />}
                    </Td>
                    <Td onClick={(e) => e.stopPropagation()} className="whitespace-nowrap">
                      {t.status === 'done' ? (
                        <span className="inline-flex items-center gap-1 text-[12.5px] text-[#047857] font-medium"><CheckCircle2 size={14} />{nameOf(t.approved_by)}</span>
                      ) : canApprove(t) ? (
                        <span className="inline-flex gap-1">
                          <Button size="sm" variant="primary" className="h-7 px-2" onClick={() => onApprove(t)}>Duyệt</Button>
                          <Button size="sm" className="h-7 px-2" onClick={() => onReturn(t)} title="Trả lại kèm ghi chú" aria-label="Trả lại kèm ghi chú"><CornerUpLeft size={13} /></Button>
                        </span>
                      ) : t.status === 'review' ? <span className="text-[12.5px] text-warn font-medium">Chờ duyệt</span> : <span className="text-muted">-</span>}
                    </Td>
                    <Td className={cx('text-right tabular-nums pr-4', t.status === 'done' ? 'font-semibold text-[#047857]' : 'text-muted')}>
                      {t.status === 'done' ? `+${DIFF[t.difficulty]?.points}` : DIFF[t.difficulty]?.points}
                    </Td>
                  </tr>
                ))}
                {sec.day && adding === sec.day && (
                  <AddRow day={sec.day} people={people} me={me} nameOf={nameOf} cols={cols} defaultWho={who !== 'all' ? who : ''}
                    onCancel={() => setAdding(null)} onAdd={(data) => onCreate({ ...data, due_date: sec.day })} />
                )}
              </Fragment>
            ))}
            {!shown.length && scope === 'all' && (
              <tr><td colSpan={cols} className="text-center text-muted py-10">Chưa có việc nào.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Td({ className, children, ...p }) {
  return <td className={cx('px-3 py-2 border-b border-line align-middle', className)} {...p}>{children}</td>
}

function StatusPill({ s }) {
  return (
    <span className="inline-flex items-center gap-1 h-6 px-2 rounded-md text-[12px] font-semibold whitespace-nowrap" style={{ background: s.soft, color: s.color }}>
      <s.icon size={12} strokeWidth={2.5} />{s.id === 'done' ? 'Xong' : s.label}
    </span>
  )
}

function AddRow({ people, me, nameOf, cols, defaultWho, onCancel, onAdd }) {
  const [title, setTitle] = useState('')
  const [who, setWho] = useState(defaultWho)
  const [diff, setDiff] = useState('medium')
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    if (!title.trim()) return
    setBusy(true)
    const ok = await onAdd({ title: title.trim(), assignee: who || null, difficulty: diff, status: 'todo' })
    setBusy(false)
    if (ok) setTitle('')
  }
  return (
    <tr className="bg-brand-soft/30">
      <td colSpan={cols} className="px-4 py-2 border-b border-line">
        <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} placeholder="Tên việc, nhấn Enter để thêm"
            onKeyDown={(e) => e.key === 'Escape' && onCancel()} aria-label="Tên việc"
            className="flex-1 min-w-[220px] h-8 rounded-lg border border-line-strong bg-surface px-2.5 text-[13px] outline-none focus:border-brand" />
          <select value={who} onChange={(e) => setWho(e.target.value)} aria-label="Người làm" className={cx(selectCls, 'h-8 w-[160px] text-[13px]')}>
            <option value="">Chưa giao</option>
            {people.map((m) => <option key={m.email} value={m.email}>{m.email === me ? `${nameOf(m.email)} (bạn)` : nameOf(m.email)}</option>)}
          </select>
          <select value={diff} onChange={(e) => setDiff(e.target.value)} aria-label="Độ khó" className={cx(selectCls, 'h-8 w-[150px] text-[13px]')}>
            {DIFFICULTY.map((d) => <option key={d.id} value={d.id}>{d.label}, {d.points} điểm</option>)}
          </select>
          <Button size="sm" variant="primary" type="submit" disabled={busy || !title.trim()}>Thêm</Button>
          <Button size="sm" variant="ghost" type="button" onClick={onCancel}>Đóng</Button>
        </form>
      </td>
    </tr>
  )
}
