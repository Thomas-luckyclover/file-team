import { useState } from 'react'
import { CheckCircle2, CornerUpLeft, Lock, Trash2 } from 'lucide-react'
import { fmtAgo, fmtFull } from '../lib/utils'
import { DIFFICULTY, DIFF, taskRights } from '../lib/rules'
import { Button, Field, Modal, ModalHeader, inputCls, selectCls } from './ui'
import { PRIORITIES, STATUSES } from './TasksView'

export default function TaskDialog({ task, defaults, project, members, me, perm, isAdmin, nameOf, onClose, onSave, onDelete, onApprove, onReturn }) {
  const isNew = !task
  const [f, setF] = useState(() => ({
    title: task?.title || defaults?.title || '', description: task?.description || '', status: task?.status || defaults?.status || 'todo',
    priority: task?.priority || 'medium', difficulty: task?.difficulty || 'medium', assignee: task?.assignee || '', due_date: task?.due_date || '',
  }))
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  const r = taskRights(task, me, perm.manage)
  const done = task?.status === 'done'
  const ownTask = !!task && task.assignee === me
  const selfBlocked = ownTask && !isAdmin            // a lead's own task is approved by the admin
  const canApprove = r.approve && task?.status === 'review' && !selfBlocked
  const readOnly = !r.edit && !r.progress
  // Done means approved, so it is only offered through the approve button
  const statuses = STATUSES.filter((s) => s.id !== 'done' || done)

  async function submit(e) {
    e.preventDefault()
    if (!f.title.trim()) return
    setBusy(true)
    const data = r.edit
      ? { ...f, title: f.title.trim(), description: f.description.trim(), assignee: f.assignee || null, due_date: f.due_date || null }
      : { status: f.status, description: f.description.trim() }
    const ok = await onSave(data)
    setBusy(false)
    if (ok) onClose()
  }
  const act = (fn) => async () => { setBusy(true); const ok = await fn(task); setBusy(false); if (ok) onClose() }

  return (
    <Modal open onClose={onClose} width="sm:max-w-xl">
      <form onSubmit={submit}>
        <ModalHeader title={isNew ? 'Việc mới' : `${project.code}-${task.number}`}
          subtitle={isNew ? project.name : `${nameOf(task.created_by)} giao ${fmtAgo(task.created_at)}`} onClose={onClose} />
        <div className="px-5 sm:px-6 space-y-4">
          {done && (
            <div className="flex items-center gap-2 rounded-lg bg-[#d1fae5] text-[#065f46] px-3 py-2 text-[13px]">
              <CheckCircle2 size={16} className="shrink-0" />
              <span><b className="font-semibold">{nameOf(task.approved_by)} đã duyệt</b> lúc {fmtFull(task.done_at)}. Việc này được {DIFF[task.difficulty]?.points} điểm.</span>
            </div>
          )}
          {!done && task?.review_note && (
            <div className="flex items-start gap-2 rounded-lg bg-warn-soft text-warn px-3 py-2 text-[13px]">
              <CornerUpLeft size={15} className="shrink-0 mt-0.5" />
              <span><b className="font-semibold">Cần sửa lại:</b> <span className="text-ink-2">{task.review_note}</span></span>
            </div>
          )}

          {r.edit ? (
            <textarea autoFocus={isNew} rows={2} value={f.title} onChange={set('title')} maxLength={200} placeholder="Tên việc" aria-label="Tên việc"
              className="w-full resize-none outline-none text-[17px] font-semibold leading-snug placeholder:text-muted/60 placeholder:font-medium" />
          ) : <h3 className="text-[17px] font-semibold leading-snug break-words">{task.title}</h3>}

          <Field label="Mô tả">
            {r.progress && !done ? (
              <textarea rows={4} value={f.description} onChange={set('description')} placeholder="Mô tả chi tiết, đường link, thế nào là xong"
                className={inputCls + ' h-auto py-2 leading-relaxed resize-y'} />
            ) : <p className="text-[13.5px] text-ink-2 whitespace-pre-wrap">{task.description || <span className="text-muted">Chưa có mô tả</span>}</p>}
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Người làm">
              <select value={f.assignee} onChange={set('assignee')} className={selectCls} disabled={!r.edit || done}>
                <option value="">Chưa giao</option>
                {members.map((m) => <option key={m.email} value={m.email}>{m.email === me ? `${m.name} (bạn)` : m.name}</option>)}
              </select>
            </Field>
            <Field label="Độ khó">
              <select value={f.difficulty} onChange={set('difficulty')} className={selectCls} disabled={!r.edit || done}>
                {DIFFICULTY.map((d) => <option key={d.id} value={d.id}>{d.label}, {d.points} điểm</option>)}
              </select>
            </Field>
            <Field label="Hạn chót">
              <input type="date" value={f.due_date} onChange={set('due_date')} className={inputCls} disabled={!r.edit || done} />
            </Field>
            <Field label="Ưu tiên">
              <select value={f.priority} onChange={set('priority')} className={selectCls} disabled={!r.edit || done}>
                {PRIORITIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Field>
            <Field label="Trạng thái">
              <select value={f.status} onChange={set('status')} className={selectCls} disabled={readOnly || (done && !perm.manage)}>
                {statuses.map((s) => <option key={s.id} value={s.id}>{s.id === 'done' ? 'Đã xong (đã duyệt)' : s.label}</option>)}
              </select>
            </Field>
          </div>

          {!perm.manage && (
            <p className="flex items-start gap-1.5 text-[12px] text-muted">
              <Lock size={12} className="mt-0.5 shrink-0" />
              {readOnly ? 'Việc này không giao cho bạn nên bạn chỉ xem được.' : 'Làm xong, bạn chuyển việc sang Chờ duyệt. Điểm chỉ được tính sau khi trưởng dự án duyệt.'}
            </p>
          )}
          {perm.manage && selfBlocked && task?.status === 'review' && (
            <p className="flex items-start gap-1.5 text-[12px] text-muted"><Lock size={12} className="mt-0.5 shrink-0" />Việc của bạn sẽ do quản trị viên duyệt.</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 px-5 sm:px-6 py-5">
          {r.remove && !isNew && <Button type="button" variant="danger-ghost" onClick={act(onDelete)}><Trash2 size={15} />Xóa</Button>}
          <div className="flex-1" />
          {readOnly ? <Button type="button" onClick={onClose}>Đóng</Button> : <>
            {!canApprove && <Button type="button" onClick={onClose}>Hủy</Button>}
            <Button type="submit" variant={canApprove ? 'default' : 'primary'} disabled={busy || !f.title.trim()}>{isNew ? 'Tạo việc' : 'Lưu'}</Button>
          </>}
          {canApprove && <>
            <Button type="button" onClick={act(onReturn)} disabled={busy}><CornerUpLeft size={15} />Trả lại</Button>
            <Button type="button" variant="primary" onClick={act(onApprove)} disabled={busy}><CheckCircle2 size={15} />Duyệt</Button>
          </>}
        </div>
      </form>
    </Modal>
  )
}
