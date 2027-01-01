import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Check, Eye, ListPlus, Lock, LockOpen, Plus, RotateCcw, ThumbsUp, Trash2 } from 'lucide-react'
import { api } from '../lib/api'
import { DIFFICULTY, DIFF } from '../lib/rules'
import { errText, fmtAgo, fmtDay, store, todayStr, weekStart } from '../lib/utils'
import { Avatar, Button, IconButton, Segmented, cx, fieldCls, selectBare } from './ui'
import { Card } from './charts'
import { DiffPill } from './ChecklistView'

// Poker cards map straight onto task difficulty, so a revealed round can set it in one press
const CARDS = [...DIFFICULTY.map((d) => ({ card: String(d.points), diff: d.id, label: d.label })), { card: '?', diff: null, label: 'Chưa rõ' }]
const CARD_DIFF = Object.fromEntries(CARDS.map((c) => [c.card, c.diff]))

// reload on any change from others, and every few seconds in case realtime is off
function useLive(load, deps) {
  useEffect(() => {
    let t
    load()
    const off = api.subscribeMeet(() => { clearTimeout(t); t = setTimeout(load, 250) })
    const iv = setInterval(load, 4000)
    return () => { clearTimeout(t); clearInterval(iv); off() }
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
}

export default function MeetingView(props) {
  const [mode, setMode] = useState(() => store.get('tf.meet') || 'poker')
  useEffect(() => { store.set('tf.meet', mode) }, [mode])
  return (
    <div className="flex-1 min-h-0 overflow-y-auto thin-scroll pb-2">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <Segmented value={mode} onChange={setMode} options={[['poker', 'Bỏ phiếu độ khó'], ['retro', 'Góp ý ẩn danh']]} className="bg-white" />
        <span className="text-[12.5px] text-ink-2">
          {mode === 'poker' ? 'Mỗi người chọn một lá bài, lật cùng lúc để không ai bị ảnh hưởng bởi người khác.' : 'Không ai biết ai viết thẻ nào, kể cả trưởng dự án và quản trị viên.'}
        </span>
      </div>
      {mode === 'poker' ? <Poker {...props} /> : <Retro {...props} />}
    </div>
  )
}

/* ---------------- Planning Poker ---------------- */
function Poker({ project, tasks, people, me, perm, nameOf, onSetDifficulty }) {
  const [rounds, setRounds] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [votes, setVotes] = useState([])
  const [voters, setVoters] = useState([])
  const [taskId, setTaskId] = useState('')
  const [topic, setTopic] = useState('')
  const [pick, setPick] = useState(null)
  const [busy, setBusy] = useState(false)

  const active = rounds.find((r) => r.id === activeId) || null
  const load = useCallback(async () => {
    try {
      const rs = await api.listRounds(project.id)
      setRounds(rs)
      const id = rs.find((r) => r.id === activeId)?.id ?? rs.find((r) => r.status === 'voting')?.id ?? rs[0]?.id ?? null
      if (id !== activeId) setActiveId(id)
      if (id) {
        const [v, w] = await Promise.all([api.listVotes(id), api.pokerVoters(id)])
        setVotes(v); setVoters(w)
      } else { setVotes([]); setVoters([]) }
    } catch (e) { toast.error(errText(e)) }
  }, [project.id, activeId])
  useLive(load, [load, me])

  const taskOf = (r) => (r?.task_id ? tasks.find((t) => t.id === r.task_id) : null)
  const open = tasks.filter((t) => t.status !== 'done').sort((a, b) => a.number - b.number)
  const mine = votes.find((v) => v.voter === me)?.card ?? null

  const tally = useMemo(() => {
    const n = Object.fromEntries(CARDS.map((c) => [c.card, 0]))
    votes.forEach((v) => { n[v.card] = (n[v.card] || 0) + 1 })
    // most picked difficulty; a tie goes to the harder card, since underestimating costs more
    const best = CARDS.filter((c) => c.diff && n[c.card] > 0).sort((a, b) => n[b.card] - n[a.card] || Number(b.card) - Number(a.card))[0]
    return { n, best: best?.diff ?? null }
  }, [votes])
  useEffect(() => { setPick(active?.result || tally.best) }, [active?.id, active?.result, tally.best])

  const act = async (fn, msg) => {
    setBusy(true)
    try { const r = await fn(); if (msg) toast.success(msg); await load(); return r ?? true } catch (e) { toast.error(errText(e)); return false } finally { setBusy(false) }
  }

  async function openRound(e) {
    e.preventDefault()
    const t = tasks.find((x) => x.id === taskId)
    const name = t ? `${project.code}-${t.number} ${t.title}` : topic.trim()
    if (!name) return
    const r = await act(() => api.createRound({ project_id: project.id, task_id: t?.id || null, topic: name.slice(0, 200) }), 'Đã mở phiên bỏ phiếu')
    if (r && r.id) setActiveId(r.id)
    setTaskId(''); setTopic('')
  }
  async function applyResult() {
    if (!active || !pick) return
    const t = taskOf(active)
    await act(async () => {
      await api.updateRound(active.id, { result: pick })
      if (t) await onSetDifficulty(t, pick)
    }, t ? `Đã đặt độ khó ${DIFF[pick].label} cho ${project.code}-${t.number}` : 'Đã lưu kết quả')
  }

  const everyone = people.filter((p) => p.email)
  const revealed = active?.status === 'revealed'

  return (
    <div className="grid gap-3 lg:grid-cols-3 items-start">
      <Card title="Các phiên bỏ phiếu" bodyClass="pt-2">
        {perm.manage && (
          <form onSubmit={openRound} className="space-y-2 pb-3 mb-2 border-b border-line">
            <select value={taskId} onChange={(e) => setTaskId(e.target.value)} aria-label="Chọn việc cần bỏ phiếu" className={cx(selectBare, 'w-full h-9 text-[13px]')}>
              <option value="">Chọn việc cần bỏ phiếu</option>
              {open.map((t) => <option key={t.id} value={t.id}>{project.code}-{t.number} {t.title}</option>)}
            </select>
            {!taskId && <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={200} placeholder="Hoặc gõ một chủ đề khác"
              aria-label="Chủ đề" className={cx(fieldCls, 'w-full h-9 text-[13px]')} />}
            <Button type="submit" variant="primary" size="sm" className="w-full" disabled={busy || (!taskId && !topic.trim())}><Plus size={15} />Mở phiên bỏ phiếu</Button>
          </form>
        )}
        {rounds.length ? (
          <ul className="-mx-2 space-y-0.5">
            {rounds.map((r) => (
              <li key={r.id}>
                <button onClick={() => setActiveId(r.id)} aria-current={r.id === activeId}
                  className={cx('w-full text-left rounded-lg px-2 py-2 cursor-pointer', r.id === activeId ? 'bg-brand-soft' : 'hover:bg-subtle')}>
                  <span className="block text-[13px] font-medium leading-snug line-clamp-2">{r.topic}</span>
                  <span className="flex items-center gap-1.5 mt-1 text-[12px] text-muted">
                    {r.status === 'voting' ? <span className="font-medium text-warn">Đang bỏ phiếu</span> : r.result ? <DiffPill d={r.result} /> : <span>Đã lật bài</span>}
                    <span>· {fmtAgo(r.created_at)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="text-[13px] text-muted py-6 text-center">{perm.manage ? 'Chọn một việc ở trên để cả nhóm bỏ phiếu độ khó.' : 'Chưa có phiên bỏ phiếu nào. Trưởng dự án sẽ mở phiên khi cần.'}</p>}
      </Card>

      <section className="panel rounded-2xl lg:col-span-2 p-4 sm:p-5 min-w-0">
        {!active ? <p className="text-[13px] text-muted py-10 text-center">Chưa có phiên nào đang mở.</p> : (
          <>
            <div className="flex items-start gap-2">
              <div className="flex-1 min-w-0">
                <h2 className="text-[16px] font-semibold leading-snug break-words">{active.topic}</h2>
                <p className="text-[12.5px] text-muted mt-0.5">{nameOf(active.created_by)} mở {fmtAgo(active.created_at)}{revealed ? '' : ' · chưa lật bài'}</p>
              </div>
              {perm.manage && <>
                {revealed && <IconButton label="Bỏ phiếu lại" disabled={busy} onClick={() => act(() => api.resetRound(active.id), 'Đã mở lại để bỏ phiếu')}><RotateCcw size={16} /></IconButton>}
                <IconButton label="Xóa phiên" disabled={busy} onClick={() => act(() => api.deleteRound(active.id), 'Đã xóa phiên')}><Trash2 size={16} /></IconButton>
              </>}
            </div>

            <div className="grid grid-cols-5 gap-2 mt-4" role="radiogroup" aria-label="Lá bài của bạn">
              {CARDS.map((c) => {
                const on = mine === c.card
                return (
                  <button key={c.card} role="radio" aria-checked={on} disabled={revealed || busy} onClick={() => act(() => api.vote(active.id, c.card))}
                    className={cx('rounded-xl border-2 py-3 sm:py-4 flex flex-col items-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed',
                      on ? 'border-brand bg-brand-soft text-brand-strong' : 'border-line-strong bg-surface hover:border-brand/60',
                      revealed && !on && 'opacity-50')}>
                    <span className="text-[22px] sm:text-[26px] font-semibold tabular-nums leading-none">{c.card}</span>
                    <span className="text-[11.5px] sm:text-[12px] font-medium">{c.label}</span>
                  </button>
                )
              })}
            </div>
            <p className="text-[12.5px] text-muted mt-2">{revealed ? (mine ? `Bạn đã chọn ${mine}.` : 'Bạn không bỏ phiếu ở phiên này.') : mine ? 'Bạn có thể đổi lá bài cho tới khi trưởng dự án lật bài.' : 'Bấm vào một lá bài để bỏ phiếu.'}</p>

            <div className="mt-4 pt-4 border-t border-line">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-[13px] font-semibold">{revealed ? 'Kết quả' : `Đã bỏ phiếu ${voters.length}/${everyone.length}`}</h3>
                <div className="flex-1" />
                {perm.manage && !revealed && <Button size="sm" variant="primary" disabled={busy || !voters.length}
                  onClick={() => act(() => api.updateRound(active.id, { status: 'revealed' }), 'Đã lật bài')}><Eye size={15} />Lật bài</Button>}
              </div>
              <ul className="flex flex-wrap gap-2">
                {everyone.map((p) => {
                  const v = votes.find((x) => x.voter === p.email)
                  const did = voters.includes(p.email)
                  return (
                    <li key={p.email} className={cx('flex items-center gap-1.5 rounded-lg px-2 h-9 ring-1 ring-line bg-surface text-[12.5px]', !did && 'opacity-55')}>
                      <Avatar email={p.email} name={p.name} size="xs" />
                      <span className="max-w-[9rem] truncate">{p.name}{p.email === me && ' (bạn)'}</span>
                      {revealed ? <b className="ml-0.5 tabular-nums">{v?.card ?? '-'}</b> : did && <Check size={13} className="text-brand" aria-label="Đã bỏ phiếu" />}
                    </li>
                  )
                })}
              </ul>

              {revealed && (
                <>
                  <div className="mt-4 space-y-1.5">
                    {CARDS.map((c) => {
                      const n = tally.n[c.card]
                      return (
                        <div key={c.card} className="flex items-center gap-2 text-[12.5px]">
                          <span className="w-20 shrink-0">{c.card} · {c.label}</span>
                          <div className="flex-1 h-2 rounded-full bg-subtle overflow-hidden"><div className="h-full rounded-full bg-brand" style={{ width: `${votes.length ? (n / votes.length) * 100 : 0}%` }} /></div>
                          <span className="w-6 text-right tabular-nums text-muted">{n}</span>
                        </div>
                      )
                    })}
                  </div>
                  {perm.manage ? (
                    <div className="mt-4 rounded-xl bg-subtle p-3">
                      <p className="text-[12.5px] text-ink-2 mb-2">{tally.best ? `Nhiều người chọn ${DIFF[tally.best].label} nhất. Bạn chốt mức nào?` : 'Chưa ai chọn được mức cụ thể. Bạn chốt mức nào?'}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {DIFFICULTY.map((d) => (
                          <button key={d.id} onClick={() => setPick(d.id)} aria-pressed={pick === d.id}
                            className={cx('h-8 px-2.5 rounded-lg text-[12.5px] font-medium ring-1 cursor-pointer', pick === d.id ? 'bg-ink text-white ring-ink' : 'bg-surface ring-line-strong hover:ring-ink/40')}>
                            {d.label} · {d.points}
                          </button>
                        ))}
                      </div>
                      <Button size="sm" variant="primary" className="mt-3" disabled={busy || !pick} onClick={applyResult}>
                        <Check size={15} />{taskOf(active) ? `Đặt độ khó cho ${project.code}-${taskOf(active).number}` : 'Lưu kết quả'}
                      </Button>
                      {active.result && <span className="ml-2 text-[12.5px] text-muted">Đã chốt: {DIFF[active.result].label}</span>}
                    </div>
                  ) : active.result && <p className="mt-3 text-[13px]">Trưởng dự án đã chốt: <DiffPill d={active.result} /></p>}
                </>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  )
}

/* ---------------- anonymous retro ---------------- */
const COLS = [
  { id: 'good', title: 'Điều làm tốt', hint: 'Nên giữ lại', color: '#059669' },
  { id: 'bad', title: 'Cần làm tốt hơn', hint: 'Chỗ còn vướng', color: '#c2410c' },
  { id: 'action', title: 'Việc nên làm tiếp', hint: 'Đề xuất cụ thể', color: '#2563eb' },
]

function Retro({ project, perm, ask, onCreateTask, me }) {
  const [retros, setRetros] = useState([])
  const [rid, setRid] = useState(null)
  const [cards, setCards] = useState([])
  const [busy, setBusy] = useState(false)
  const retro = retros.find((r) => r.id === rid) || null

  const load = useCallback(async () => {
    try {
      const rs = await api.listRetros(project.id)
      setRetros(rs)
      const id = rs.find((r) => r.id === rid)?.id ?? rs[0]?.id ?? null
      if (id !== rid) setRid(id)
      setCards(id ? await api.listRetroCards(id) : [])
    } catch (e) { toast.error(errText(e)) }
  }, [project.id, rid])
  useLive(load, [load, me])

  const act = async (fn, msg) => {
    setBusy(true)
    try { const r = await fn(); if (msg) toast.success(msg); await load(); return r ?? true } catch (e) { toast.error(errText(e)); return false } finally { setBusy(false) }
  }
  async function newRetro() {
    const r = await ask({ title: 'Buổi góp ý mới', input: 'Tên buổi góp ý', value: `Góp ý tuần ${fmtDay(weekStart(todayStr()))}`, okText: 'Tạo' })
    if (!r?.text?.trim()) return
    const row = await act(() => api.createRetro({ project_id: project.id, title: r.text.trim().slice(0, 120) }), 'Đã tạo buổi góp ý')
    if (row?.id) setRid(row.id)
  }
  async function removeRetro() {
    const r = await ask({ title: `Xóa "${retro.title}"?`, text: 'Mọi thẻ góp ý trong buổi này sẽ bị xóa.', okText: 'Xóa', danger: true })
    if (r) { await act(() => api.deleteRetro(retro.id), 'Đã xóa buổi góp ý'); setRid(null) }
  }
  const closed = retro?.status === 'closed'

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {retros.length > 1 && (
          <select value={rid || ''} onChange={(e) => setRid(e.target.value)} aria-label="Chọn buổi góp ý" className={cx(selectBare, 'h-9 w-[240px] text-[13px] bg-white')}>
            {retros.map((r) => <option key={r.id} value={r.id}>{r.title}{r.status === 'closed' ? ' (đã kết thúc)' : ''}</option>)}
          </select>
        )}
        {retros.length === 1 && <h2 className="text-[15px] font-semibold">{retro?.title}</h2>}
        {closed && <span className="inline-flex items-center gap-1 text-[12.5px] text-muted"><Lock size={13} />Đã kết thúc, chỉ xem</span>}
        <div className="flex-1" />
        {perm.manage && retro && <>
          <Button size="sm" disabled={busy} onClick={() => act(() => api.updateRetro(retro.id, { status: closed ? 'open' : 'closed' }), closed ? 'Đã mở lại buổi góp ý' : 'Đã kết thúc buổi góp ý')}>
            {closed ? <LockOpen size={15} /> : <Lock size={15} />}{closed ? 'Mở lại' : 'Kết thúc'}
          </Button>
          <IconButton label="Xóa buổi góp ý" disabled={busy} onClick={removeRetro}><Trash2 size={16} /></IconButton>
        </>}
        {perm.manage && <Button size="sm" variant="primary" onClick={newRetro}><Plus size={15} />Tạo buổi góp ý</Button>}
      </div>

      {!retro ? (
        <section className="panel rounded-2xl p-8 text-center text-[13px] text-muted">
          {perm.manage ? 'Tạo một buổi góp ý để cả nhóm viết ẩn danh điều làm tốt, điều cần sửa và việc nên làm tiếp.' : 'Chưa có buổi góp ý nào. Trưởng dự án sẽ tạo khi cần.'}
        </section>
      ) : (
        <div className="grid gap-3 md:grid-cols-3 items-start">
          {COLS.map((col) => (
            <RetroColumn key={col.id} col={col} cards={cards.filter((c) => c.col === col.id)} closed={closed} busy={busy} perm={perm}
              onAdd={(body) => act(() => api.addRetroCard(retro.id, col.id, body))}
              onVote={(c) => act(() => api.voteRetroCard(c.id, !c.mine))}
              onDelete={(c) => act(() => api.deleteRetroCard(c.id), 'Đã xóa thẻ')}
              onTask={(c) => onCreateTask({ title: c.body.slice(0, 200) })} />
          ))}
        </div>
      )}
    </>
  )
}

function RetroColumn({ col, cards, closed, busy, perm, onAdd, onVote, onDelete, onTask }) {
  const [text, setText] = useState('')
  const sorted = [...cards].sort((a, b) => b.votes - a.votes || a.created_at.localeCompare(b.created_at))
  async function submit(e) {
    e.preventDefault()
    if (!text.trim()) return
    if (await onAdd(text.trim())) setText('')
  }
  return (
    <section className="panel rounded-2xl p-3 sm:p-4 min-w-0">
      <div className="flex items-center gap-2 mb-2">
        <span className="size-2.5 rounded-full shrink-0" style={{ background: col.color }} />
        <h3 className="text-[14px] font-semibold">{col.title}</h3>
        <span className="text-[12px] text-muted">{cards.length}</span>
      </div>
      {!closed && (
        <form onSubmit={submit} className="mb-2">
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={500} placeholder={`${col.hint}. Không ai biết bạn viết.`} aria-label={`Thêm thẻ vào ${col.title}`}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(e) } }}
            className={cx(fieldCls, 'w-full py-2 text-[13px] resize-none')} />
          <div className="flex justify-end mt-1"><Button size="sm" type="submit" disabled={busy || !text.trim()}>Thêm thẻ</Button></div>
        </form>
      )}
      <ul className="space-y-2">
        {sorted.map((c) => (
          <li key={c.id} className="rounded-xl bg-surface ring-1 ring-line p-2.5">
            <p className="text-[13.5px] whitespace-pre-wrap break-words">{c.body}</p>
            <div className="flex items-center gap-1 mt-2">
              <button onClick={() => onVote(c)} disabled={closed || busy} aria-pressed={c.mine} title={c.mine ? 'Bỏ đồng ý' : 'Đồng ý với thẻ này'}
                className={cx('inline-flex items-center gap-1 h-7 px-2 rounded-md text-[12.5px] font-medium ring-1 cursor-pointer disabled:cursor-default',
                  c.mine ? 'bg-brand-soft text-brand-strong ring-brand/30' : 'bg-surface text-ink-2 ring-line-strong hover:ring-brand/40')}>
                <ThumbsUp size={13} />{c.votes}
              </button>
              <div className="flex-1" />
              {perm.manage && col.id === 'action' && <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => onTask(c)}><ListPlus size={14} />Tạo việc</Button>}
              {perm.manage && <IconButton label="Xóa thẻ" className="size-7" disabled={busy} onClick={() => onDelete(c)}><Trash2 size={14} /></IconButton>}
            </div>
          </li>
        ))}
        {!cards.length && <li className="rounded-xl border border-dashed border-line-strong/70 py-4 text-center text-[12.5px] text-muted">Chưa có thẻ nào</li>}
      </ul>
    </section>
  )
}
