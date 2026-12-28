import { useMemo, useState } from 'react'
import { CheckCircle2, Info } from 'lucide-react'
import { Card, Legend, StackBar } from './charts'
import { Avatar, Badge, Segmented, cx } from './ui'
import { DIFFICULTY, DIFF } from '../lib/rules'
import { dayKey, dayOffset, fmtAgo } from '../lib/utils'

// one hue, light to dark, by difficulty
const RAMP = { easy: '#9ddcc0', medium: '#4fbf95', complex: '#1a9670', very_complex: '#065f46' }
const PERIODS = [['7', '7 ngày'], ['30', '30 ngày'], ['all', 'Toàn bộ']]

export default function ContribView({ project, tasks, scores, people, me, admins, perm, nameOf }) {
  const [period, setPeriod] = useState('30')

  const d = useMemo(() => {
    const from = period === 'all' ? '' : dayOffset(-(Number(period) - 1))
    const inP = (t) => t && dayKey(t) >= from
    const done = scores.filter((s) => inP(s.done_at))
    const seat = Object.fromEntries(people.map((p) => [p.email, p.role]))
    const emails = [...new Set([...people.map((p) => p.email), ...done.map((s) => s.assignee)])]

    const rows = emails.map((email) => {
      const mine = done.filter((s) => s.assignee === email)
      const withDue = mine.filter((s) => s.due_date)
      const onTime = withDue.filter((s) => dayKey(s.done_at) <= s.due_date).length
      const by = Object.fromEntries(DIFFICULTY.map((x) => [x.id, mine.filter((s) => s.difficulty === x.id).length]))
      const pts = mine.reduce((n, s) => n + (DIFF[s.difficulty]?.points || 0), 0)
      return { email, n: mine.length, by, pts, onTime: withDue.length ? Math.round((onTime / withDue.length) * 100) : null, seat: seat[email], gone: !(email in seat) }
    }).sort((a, b) => b.pts - a.pts || b.n - a.n || nameOf(a.email).localeCompare(nameOf(b.email)))

    let rank = 0, last = null
    rows.forEach((r, i) => { if (r.pts !== last) { rank = i + 1; last = r.pts } r.rank = r.pts ? rank : null })

    const feed = tasks.filter((t) => t.status === 'done' && t.done_at && inP(t.done_at))
      .sort((a, b) => b.done_at.localeCompare(a.done_at)).slice(0, 8)
    return { rows, feed, total: rows.reduce((s, r) => s + r.pts, 0), nDone: done.length }
  }, [period, scores, tasks, people, nameOf])

  const max = Math.max(1, ...d.rows.map((r) => r.pts))

  return (
    <div className="flex-1 min-h-0 overflow-y-auto thin-scroll -mx-1 px-1 pb-4">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <Segmented value={period} onChange={setPeriod} options={PERIODS} className="bg-white" />
        <span className="text-[12.5px] text-ink-2 tabular-nums">{d.nDone} việc đã duyệt, {d.total} điểm</span>
      </div>

      <div className="grid lg:grid-cols-3 gap-3">
        <Card title="Bảng điểm" className="lg:col-span-2" bodyClass="pt-2 px-0 sm:px-0"
          aside={<Legend items={DIFFICULTY.map((x) => [x.label, RAMP[x.id]])} />}>
          {d.total ? (
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-[11.5px] text-muted text-left border-b border-line">
                  <th className="font-medium pl-4 sm:pl-5 pr-2 py-2 w-10">#</th>
                  <th className="font-medium px-2 py-2">Người</th>
                  <th className="font-medium px-2 py-2 text-right hidden sm:table-cell">Việc đã duyệt</th>
                  <th className="font-medium px-2 py-2 text-right hidden md:table-cell">Đúng hạn</th>
                  <th className="font-medium pl-2 pr-4 sm:pr-5 py-2 text-right">Điểm</th>
                </tr>
              </thead>
              <tbody>
                {d.rows.map((r) => (
                  <tr key={r.email} className={cx('border-b border-line last:border-0', r.email === me && 'bg-brand-soft/45')}>
                    <td className="pl-4 sm:pl-5 pr-2 py-2.5 align-top">
                      {r.rank ? <span className={cx('inline-grid place-items-center size-6 rounded-full text-[12px] font-bold tabular-nums',
                        r.rank === 1 ? 'bg-ink text-white' : r.rank <= 3 ? 'bg-brand-soft text-brand-strong' : 'text-muted')}>{r.rank}</span>
                        : <span className="inline-block w-6 text-center text-muted">·</span>}
                    </td>
                    <td className="px-2 py-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar email={r.email} name={nameOf(r.email)} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={cx('font-medium truncate', r.gone && 'text-muted')}>{nameOf(r.email)}</span>
                            {r.email === me && <span className="text-[11px] text-muted">(bạn)</span>}
                            {admins.includes(r.email) && <Badge tone="dark">Quản trị viên</Badge>}
                            {r.seat === 'lead' && <Badge tone="brand">Trưởng dự án</Badge>}
                            {r.gone && <span className="text-[11px] text-muted">đã rời dự án</span>}
                          </div>
                          <div className="mt-1.5 max-w-72">
                            <StackBar height={6} total={max} title={`${r.pts} điểm`}
                              parts={DIFFICULTY.map((x) => ({ key: x.id, value: r.by[x.id] * x.points, color: RAMP[x.id], title: `${x.label}: ${r.by[x.id]} việc, ${r.by[x.id] * x.points} điểm` }))} />
                          </div>
                          <div className="sm:hidden mt-1 text-[11.5px] text-muted tabular-nums">{r.n} việc đã duyệt{r.onTime != null && ` · đúng hạn ${r.onTime}%`}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-nums hidden sm:table-cell align-top">
                      {r.n}
                      {r.n > 0 && <span className="block text-[11px] text-muted whitespace-nowrap">{DIFFICULTY.filter((x) => r.by[x.id]).map((x) => `${r.by[x.id]} ${x.short}`).join(' · ')}</span>}
                    </td>
                    <td className={cx('px-2 py-2.5 text-right tabular-nums hidden md:table-cell align-top', r.onTime != null && r.onTime < 60 && 'text-warn font-medium')}>
                      {r.onTime == null ? <span className="text-muted">-</span> : `${r.onTime}%`}
                    </td>
                    <td className="pl-2 pr-4 sm:pr-5 py-2.5 text-right tabular-nums font-semibold text-[14px] align-top">{r.pts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="text-[13px] text-muted py-8 text-center">Chưa có việc nào được duyệt trong thời gian này.</p>}
          <p className="flex items-start gap-1.5 px-4 sm:px-5 pt-3 mt-1 border-t border-line text-[12px] text-muted">
            <Info size={13} className="mt-px shrink-0" />
            Điểm chỉ tính cho việc đã được duyệt và cộng cho người làm: Dễ 1 điểm, Vừa 2, Khó 4, Rất khó 8. Việc của trưởng dự án do quản trị viên duyệt.
          </p>
        </Card>

        <Card title={perm.manage ? 'Mới duyệt' : 'Việc của bạn mới được duyệt'}>
          {d.feed.length ? (
            <ul className="space-y-3">
              {d.feed.map((t) => (
                <li key={t.id} className="flex gap-2.5">
                  <span className="mt-0.5 size-6 shrink-0 rounded-full grid place-items-center bg-[#d1fae5] text-[#047857]"><CheckCircle2 size={13} /></span>
                  <div className="min-w-0 text-[13px] leading-snug">
                    <span className="text-ink-2">{project.code}-{t.number} </span><span className="font-medium break-words">{t.title}</span>
                    <div className="text-[12px] text-muted mt-0.5">
                      {nameOf(t.assignee)} <b className="font-semibold text-[#047857]">+{DIFF[t.difficulty]?.points}</b>, {nameOf(t.approved_by)} duyệt {fmtAgo(t.done_at)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="text-[13px] text-muted py-6 text-center">Chưa có việc nào được duyệt trong thời gian này.</p>}
        </Card>
      </div>
    </div>
  )
}
