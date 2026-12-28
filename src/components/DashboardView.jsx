import { useMemo } from 'react'
import { AlertTriangle, CheckCircle2, CircleDot, FileUp, ListChecks } from 'lucide-react'
import { STATUSES, isOverdue, DueChip } from './TasksView'
import { Card, Columns, Legend, Stat, StackBar } from './charts'
import { Avatar, FileIcon, cx } from './ui'
import { dayKey, dayOffset, daysUntil, fmtAgo, fmtDay, weekday } from '../lib/utils'

const S = Object.fromEntries(STATUSES.map((s) => [s.id, s]))
const OPEN = ['todo', 'doing', 'review']

export default function DashboardView({ project, perm, tasks, files, versions, people, me, nameOf, onOpenTask, onOpenFile, onShowTasks }) {
  const d = useMemo(() => {
    const by = (st) => tasks.filter((t) => t.status === st).length
    const done = by('done')
    const overdue = tasks.filter(isOverdue).sort((a, b) => a.due_date.localeCompare(b.due_date))
    const doneOn = {}
    tasks.forEach((t) => { if (t.status === 'done' && t.done_at) { const k = dayKey(t.done_at); doneOn[k] = (doneOn[k] || 0) + 1 } })
    const days = Array.from({ length: 14 }, (_, i) => {
      const key = dayOffset(i - 13)
      const n = doneOn[key] || 0
      return { key, value: n, label: i === 13 ? 'Nay' : i % 2 === 1 ? fmtDay(key).slice(0, 2) : '', tip: `${weekday(key)} ${fmtDay(key)}: ${n} task xong` }
    })
    const week = days.slice(7).reduce((s, x) => s + x.value, 0)
    const prevWeek = days.slice(0, 7).reduce((s, x) => s + x.value, 0)
    const attention = tasks.filter((t) => t.status !== 'done' && ((t.due_date && daysUntil(t.due_date) <= 3) || (perm.manage && t.status === 'review')))
      .sort((a, b) => (b.status === 'review') - (a.status === 'review') || (a.due_date || '9').localeCompare(b.due_date || '9'))

    const emails = [...new Set([...people.map((p) => p.email), ...tasks.filter((t) => t.assignee && t.status !== 'done').map((t) => t.assignee)])]
    const load = emails.map((email) => {
      const mine = tasks.filter((t) => t.assignee === email && t.status !== 'done')
      return { email, open: mine.length, late: mine.filter(isOverdue).length, parts: OPEN.map((st) => ({ key: st, value: mine.filter((t) => t.status === st).length, color: S[st].color, title: `${S[st].label}: ${mine.filter((t) => t.status === st).length}` })) }
    }).sort((a, b) => b.open - a.open || nameOf(a.email).localeCompare(nameOf(b.email)))
    const unassigned = tasks.filter((t) => !t.assignee && t.status !== 'done').length

    const fileName = Object.fromEntries(files.map((f) => [f.id, f.name]))
    const recent = versions.filter((v) => fileName[v.file_id]).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6)

    return { total: tasks.length, done, doing: by('doing'), review: by('review'), open: tasks.length - done, overdue, days, week, prevWeek, attention, load, unassigned, recent, fileName }
  }, [tasks, files, versions, people, nameOf, perm.manage])

  const pct = d.total ? Math.round((d.done / d.total) * 100) : 0
  const maxOpen = Math.max(1, ...d.load.map((x) => x.open))
  const diff = d.week - d.prevWeek
  const oldest = d.overdue[0] ? -daysUntil(d.overdue[0].due_date) : 0

  return (
    <div className="flex-1 min-h-0 overflow-y-auto thin-scroll -mx-1 px-1 pb-4">
      {!perm.manage && <p className="mb-3 text-[12.5px] text-ink-2">Số liệu ở đây chỉ tính những việc được giao cho bạn.</p>}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Hoàn thành" icon={CheckCircle2} value={`${pct}%`} sub={`${d.done} trên ${d.total} việc`}>
          <div className="mt-2.5"><StackBar height={6} total={d.total} parts={[{ key: 'd', value: d.done, color: S.done.color }]} /></div>
        </Stat>
        <Stat label="Chưa xong" icon={CircleDot} value={d.open} sub={`${d.doing} đang làm, ${d.review} chờ duyệt`} />
        <Stat label="Trễ hạn" icon={AlertTriangle} value={d.overdue.length} tone={d.overdue.length ? 'danger' : undefined}
          sub={d.overdue.length ? `Việc trễ lâu nhất: ${oldest} ngày` : 'Không có việc nào trễ'} />
        <Stat label="Xong trong 7 ngày" icon={ListChecks} value={d.week}
          sub={diff === 0 ? 'Bằng tuần trước' : `${diff > 0 ? 'Nhiều hơn' : 'Ít hơn'} tuần trước ${Math.abs(diff)} việc`} />
      </div>

      <div className="grid lg:grid-cols-3 gap-3 mt-3">
        <Card title="Việc xong mỗi ngày" aside={<span className="text-[12px] text-muted">14 ngày gần nhất</span>} className="lg:col-span-2" bodyClass="pt-6">
          <Columns days={d.days} color={S.done.color} />
        </Card>
        <Card title="Trạng thái" aside={<span className="text-[12px] text-muted tabular-nums">{d.total} việc</span>}>
          <StackBar height={12} parts={STATUSES.map((s) => ({ key: s.id, value: tasks.filter((t) => t.status === s.id).length, color: s.color, title: s.label }))} />
          <ul className="mt-4 space-y-2.5">
            {STATUSES.map((s) => {
              const n = tasks.filter((t) => t.status === s.id).length
              return (
                <li key={s.id} className="flex items-center gap-2 text-[13px]">
                  <s.icon size={15} style={{ color: s.color }} />
                  <span className="flex-1 text-ink-2">{s.label}</span>
                  <span className="tabular-nums font-semibold">{n}</span>
                  <span className="w-10 text-right tabular-nums text-muted text-[12px]">{d.total ? Math.round((n / d.total) * 100) : 0}%</span>
                </li>
              )
            })}
          </ul>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-3 mt-3">
        <Card title="Cần để ý" className="lg:col-span-2"
          aside={d.overdue.length > 0 && <button onClick={onShowTasks} className="text-[12.5px] font-medium text-brand hover:text-brand-strong cursor-pointer">Xem trên bảng</button>}>
          {d.attention.length ? (
            <ul className="-mx-2">
              {d.attention.slice(0, 7).map((t) => (
                <li key={t.id}>
                  <button onClick={() => onOpenTask(t)} className={cx('w-full flex items-center gap-3 px-2 py-2 rounded-lg text-left hover:bg-subtle cursor-pointer', isOverdue(t) && 'bg-danger-soft/50')}>
                    <span className="text-[11.5px] font-semibold text-muted tabular-nums w-14 shrink-0">{project.code}-{t.number}</span>
                    <span className="flex-1 min-w-0 text-[13.5px] truncate">{t.title}</span>
                    {t.status === 'review' && <span className="inline-flex items-center h-5 px-1.5 rounded-md text-[11.5px] font-semibold bg-warn-soft text-warn whitespace-nowrap">Chờ duyệt</span>}
                    <DueChip t={t} />
                    {t.assignee ? <Avatar email={t.assignee} name={nameOf(t.assignee)} size="sm" /> : <span className="size-6 rounded-full border border-dashed border-line-strong shrink-0" title="Chưa giao" />}
                  </button>
                </li>
              ))}
              {d.attention.length > 7 && <li className="px-2 pt-1 text-[12.5px] text-muted">Còn {d.attention.length - 7} việc nữa</li>}
            </ul>
          ) : <p className="text-[13px] text-muted py-6 text-center">Không có việc nào trễ hạn, sắp đến hạn hoặc đang chờ duyệt.</p>}
        </Card>

        <Card title="Việc mỗi người đang làm" aside={<Legend items={OPEN.map((st) => [S[st].label, S[st].color])} />} bodyClass="pt-3">
          <ul className="space-y-3">
            {d.load.map((x) => (
              <li key={x.email} className="flex items-center gap-2.5">
                <Avatar email={x.email} name={nameOf(x.email)} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 text-[13px]">
                    <span className="truncate font-medium">{nameOf(x.email)}</span>
                    {x.email === me && <span className="text-[11px] text-muted">(bạn)</span>}
                    <span className="flex-1" />
                    {x.late > 0 && <span className="inline-flex items-center gap-0.5 text-[11.5px] font-semibold text-danger"><AlertTriangle size={11} />{x.late} việc trễ</span>}
                    <span className="tabular-nums font-semibold w-5 text-right">{x.open}</span>
                  </div>
                  <div className="mt-1"><StackBar height={6} total={maxOpen} parts={x.parts} title={`${nameOf(x.email)}: ${x.open} việc chưa xong`} /></div>
                </div>
              </li>
            ))}
          </ul>
          {d.unassigned > 0 && <p className="mt-3 pt-3 border-t border-line text-[12.5px] text-muted">{d.unassigned} việc chưa giao cho ai</p>}
        </Card>
      </div>

      <Card title="Tệp mới cập nhật" className="mt-3" aside={<FileUp size={15} className="text-muted" />}>
        {d.recent.length ? (
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-1 -mx-2">
            {d.recent.map((v) => (
              <li key={v.id}>
                <button onClick={() => onOpenFile(v.file_id)} className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-subtle text-left cursor-pointer">
                  <FileIcon name={d.fileName[v.file_id]} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium truncate">{d.fileName[v.file_id]}</span>
                    <span className="block text-[12px] text-muted truncate">{v.version > 1 ? `Bản ${v.version}` : 'Tải lên'} · {nameOf(v.uploaded_by)} · {fmtAgo(v.created_at)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="text-[13px] text-muted py-4 text-center">Chưa có tệp nào.</p>}
      </Card>
    </div>
  )
}
