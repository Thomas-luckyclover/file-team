import { useMemo, useState } from 'react'
import { AlignLeft, CalendarDays, CheckCircle2, Circle, CircleDashed, CircleDot, CornerUpLeft, Plus } from 'lucide-react'
import { daysUntil, dueLabel, store } from '../lib/utils'
import { Avatar, Button, Segmented, cx } from './ui'
import ChecklistView, { DiffPill } from './ChecklistView'
import { MobileSearch } from './ProjectHeader'

export const STATUSES = [
  { id: 'todo', label: 'Cần làm', icon: Circle, color: '#475569', soft: '#e2e8f0' },
  { id: 'doing', label: 'Đang làm', icon: CircleDot, color: '#2563eb', soft: '#dbeafe' },
  { id: 'review', label: 'Chờ duyệt', icon: CircleDashed, color: '#c2410c', soft: '#ffedd5' },
  { id: 'done', label: 'Đã xong', icon: CheckCircle2, color: '#059669', soft: '#d1fae5' },
]
export const PRIORITIES = [['high', 'Cao'], ['medium', 'Trung bình'], ['low', 'Thấp']]

const DRAG = 'application/x-tf-task'
export const isOverdue = (t) => t.status !== 'done' && t.due_date && daysUntil(t.due_date) < 0

export default function TasksView(props) {
  const { project, tasks, members, me, perm, q, setQ, nameOf, onOpen, onCreate, onQuickAdd, onMove } = props
  const [mode, setModeRaw] = useState(() => store.get('tf.taskview') || 'board')
  const setMode = (m) => { setModeRaw(m); store.set('tf.taskview', m) }
  const [filter, setFilter] = useState('all')
  const term = q.trim().toLowerCase()

  const shown = useMemo(() => tasks.filter((t) => {
    if (term && !(t.title.toLowerCase().includes(term) || `${project.code}-${t.number}`.toLowerCase().includes(term))) return false
    if (filter === 'overdue') return isOverdue(t)
    if (filter === 'review') return t.status === 'review'
    if (filter === 'none') return !t.assignee
    if (filter.includes('@')) return t.assignee === filter
    return true
  }), [tasks, term, filter, project.code])

  const overdue = tasks.filter(isOverdue).length
  const review = tasks.filter((t) => t.status === 'review').length
  const chips = [['all', 'Tất cả'], ['overdue', `Quá hạn${overdue ? ' ' + overdue : ''}`], perm.manage && ['review', `Chờ duyệt${review ? ' ' + review : ''}`], perm.manage && ['none', 'Chưa giao']].filter(Boolean)
  const who = filter.includes('@') ? filter : 'all'

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented value={mode} onChange={setMode} options={[['board', 'Theo cột'], ['sheet', 'Bảng kiểm']]} className="bg-white" />
        {!perm.manage && <span className="text-[12.5px] text-ink-2">Những việc được giao cho bạn</span>}
        {mode === 'board' && (
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full">
            {chips.map(([id, label]) => (
              <button key={id} onClick={() => setFilter(id)}
                className={cx('h-8 px-3 rounded-full text-[12.5px] font-medium whitespace-nowrap cursor-pointer transition-colors',
                  filter === id ? (id === 'overdue' ? 'bg-danger text-white' : id === 'review' ? 'bg-warn text-white' : 'bg-ink text-white') : 'bg-white text-ink-2 hover:text-ink ring-1 ring-inset ring-line-strong/60 shadow-[0_1px_0_rgb(7_95_79/.06)]',
                  id === 'overdue' && overdue && filter !== id && '!text-danger', id === 'review' && review && filter !== id && '!text-warn')}>{label}</button>
            ))}
          </div>
        )}
        {perm.manage && (
          <div className="flex items-center gap-1">
            <span className="w-px h-5 bg-line-strong/60 mx-1 shrink-0" />
            <div className="flex -space-x-1">
              {members.map((m) => (
                <button key={m.email} onClick={() => setFilter(filter === m.email ? 'all' : m.email)} title={`Lọc theo ${m.name}`} aria-pressed={filter === m.email}
                  className={cx('rounded-full cursor-pointer transition-transform hover:-translate-y-0.5', filter === m.email && 'relative z-10 ring-2 ring-brand rounded-full')}>
                  <Avatar email={m.email} name={m.name} size="sm" />
                </button>
              ))}
            </div>
            {who !== 'all' && <button onClick={() => setFilter('all')} className="ml-1 text-[12.5px] font-medium text-brand hover:text-brand-strong cursor-pointer whitespace-nowrap">Bỏ lọc</button>}
          </div>
        )}
        <div className="flex-1" />
        {perm.manage && mode === 'board' && <Button variant="primary" onClick={() => onCreate('todo')}><Plus size={16} />Tạo việc</Button>}
      </div>
      {mode === 'board' && <MobileSearch q={q} setQ={setQ} placeholder="Tìm việc" />}

      {mode === 'sheet' ? (
        <ChecklistView {...props} tasks={tasks.filter((t) => !term || t.title.toLowerCase().includes(term) || `${project.code}-${t.number}`.toLowerCase().includes(term))} people={members} who={who} />
      ) : (
        <div className="flex-1 min-h-0 overflow-x-auto overflow-y-hidden thin-scroll snap-x snap-mandatory sm:snap-none">
          <div className="h-full flex items-start gap-3 w-max lg:w-full pb-2">
            {STATUSES.map((s) => (
              <Lane key={s.id} s={s} tasks={shown.filter((t) => t.status === s.id).sort((a, b) => a.position - b.position)} all={tasks}
                code={project.code} nameOf={nameOf} me={me} manage={perm.manage} onOpen={onOpen} onQuickAdd={(title) => onQuickAdd(title, s.id)} onMove={onMove} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function Lane({ s, tasks, all, code, nameOf, me, manage, onOpen, onQuickAdd, onMove }) {
  const [over, setOver] = useState(false)
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')
  const Icon = s.icon

  const drop = (e) => {
    e.preventDefault(); setOver(false)
    const t = all.find((x) => x.id === e.dataTransfer.getData(DRAG))
    if (!t) return
    const max = all.filter((x) => x.status === s.id && x.id !== t.id).reduce((m, x) => Math.max(m, x.position), 0)
    if (t.status !== s.id) onMove(t, s.id, max + 1)
  }
  const submit = (e) => {
    e.preventDefault()
    if (title.trim()) onQuickAdd(title.trim())
    setTitle('')
  }

  return (
    <section aria-label={s.label}
      onDragOver={(e) => { if ([...e.dataTransfer.types].includes(DRAG)) { e.preventDefault(); setOver(true) } }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(false)} onDrop={drop}
      className={cx('lane snap-start w-[min(284px,84vw)] lg:w-auto lg:flex-1 lg:min-w-0 shrink-0 max-h-full flex flex-col rounded-2xl', over && 'ring-2 ring-brand')}>
      <span className="h-1 mx-3 rounded-b-full shrink-0" style={{ background: s.color }} aria-hidden />
      <header className="flex items-center gap-2 px-3 h-11 shrink-0">
        <span className="inline-flex items-center gap-1.5 h-6 pl-1.5 pr-2 rounded-md text-[12.5px] font-semibold" style={{ background: s.soft, color: s.color }}>
          <Icon size={14} strokeWidth={2.5} />{s.label}
        </span>
        <span className="text-[12px] font-semibold text-ink-2 tabular-nums">{tasks.length}</span>
      </header>
      <div className="flex-1 min-h-0 overflow-y-auto thin-scroll px-2 pb-1 space-y-2">
        {tasks.map((t) => <TaskCard key={t.id} t={t} code={code} who={nameOf(t.assignee)} drag={t.status !== 'done' ? manage || t.assignee === me : manage} onOpen={() => onOpen(t)} />)}
        {!tasks.length && !adding && <div className="rounded-xl border border-dashed border-line-strong/70 py-5 text-center text-[12.5px] text-muted">Chưa có việc</div>}
      </div>
      {manage && s.id !== 'done' && <div className="p-2 pt-1">
        {adding ? (
          <form onSubmit={submit} className="rounded-xl bg-surface p-2 pop-shadow">
            <textarea autoFocus rows={2} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} placeholder="Tên việc"
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) submit(e); if (e.key === 'Escape') setAdding(false) }}
              className="w-full resize-none outline-none text-[13.5px] leading-snug px-1" />
            <div className="flex justify-end gap-1.5 mt-1">
              <Button size="sm" variant="ghost" type="button" onClick={() => { setAdding(false); setTitle('') }}>Hủy</Button>
              <Button size="sm" variant="primary" type="submit" disabled={!title.trim()}>Thêm</Button>
            </div>
          </form>
        ) : (
          <button onClick={() => setAdding(true)}
            className="w-full flex items-center gap-1.5 rounded-lg h-9 px-2 text-[13px] text-muted hover:text-ink hover:bg-white/80 transition-colors cursor-pointer">
            <Plus size={15} /> Thêm việc
          </button>
        )}
      </div>}
      {(!manage || s.id === 'done') && <div className="h-2 shrink-0" />}
    </section>
  )
}

function PriorityMark({ p }) {
  const n = p === 'high' ? 3 : p === 'medium' ? 2 : 1
  const color = p === 'high' ? 'bg-danger' : p === 'medium' ? 'bg-[#f59e0b]' : 'bg-[#64748b]'
  return (
    <span className="inline-flex items-end gap-[2px] h-3" title={'Mức ưu tiên: ' + PRIORITIES.find(([id]) => id === p)?.[1].toLowerCase()}>
      {[1, 2, 3].map((i) => <span key={i} className={cx('w-[3px] rounded-sm', i <= n ? color : 'bg-line')} style={{ height: 4 + i * 2.5 }} />)}
    </span>
  )
}

export function DueChip({ t }) {
  if (!t.due_date) return null
  const n = daysUntil(t.due_date)
  const done = t.status === 'done'
  const tone = done ? 'text-muted' : n < 0 ? 'bg-danger text-white font-semibold' : n <= 1 ? 'bg-warn-soft text-warn font-semibold' : 'bg-subtle text-ink-2'
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-md px-1.5 h-5 text-[11.5px]', tone)}>
      <CalendarDays size={11.5} />{n < 0 && !done ? `Trễ ${-n} ngày` : dueLabel(t.due_date)}
    </span>
  )
}

function TaskCard({ t, code, who, drag, onOpen }) {
  const late = isOverdue(t)
  return (
    <article draggable={drag} onDragStart={(e) => { e.dataTransfer.setData(DRAG, t.id); e.dataTransfer.effectAllowed = 'move' }}
      onClick={onOpen} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen())} tabIndex={0} role="button"
      aria-label={`Mở việc ${t.title}`}
      className={cx('raise relative rounded-xl bg-surface p-3 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-brand overflow-hidden', late && 'bg-[#fff8f8]', t.status === 'done' && 'opacity-80')}>
      {late && <span className="absolute left-0 inset-y-0 w-1 bg-danger" aria-hidden />}
      <div className="flex items-center gap-2 text-[11.5px] text-muted">
        <span className="font-semibold tabular-nums tracking-wide text-ink-2/80">{code}-{t.number}</span>
        <PriorityMark p={t.priority} />
        <DiffPill d={t.difficulty} className="ml-auto" />
      </div>
      <h3 className={cx('mt-1 text-[13.5px] font-medium leading-snug break-words line-clamp-3', t.status === 'done' && 'line-through decoration-muted/60')}>{t.title}</h3>
      <div className="mt-2.5 flex items-center gap-1.5 min-h-6">
        <DueChip t={t} />
        {t.description && <AlignLeft size={13} className="text-muted" aria-label="Có mô tả" />}
        {t.review_note && t.status !== 'done' && <CornerUpLeft size={13} className="text-warn" aria-label="Cần sửa lại" />}
        <span className="ml-auto">
          {t.assignee ? <Avatar email={t.assignee} name={who} size="sm" className="ring-0" />
            : <span title="Chưa giao" className="grid place-items-center size-6 rounded-full border border-dashed border-line-strong text-muted text-[10px]">?</span>}
        </span>
      </div>
    </article>
  )
}
