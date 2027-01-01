import { useState } from 'react'
import { ShieldCheck, X } from 'lucide-react'
import { isEmail } from '../lib/utils'
import { Avatar, Badge, Button, IconButton, Modal, ModalHeader, fieldCls, selectBare, cx } from './ui'

export default function MembersDialog({ project, members, admins = [], me, perm, onJoin, onClose, onAdd, onRole, onRemove }) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('member')
  const [busy, setBusy] = useState(false)
  const list = [...members].sort((a, b) => (a.role === 'lead' ? -1 : 0) - (b.role === 'lead' ? -1 : 0) || a.name.localeCompare(b.name))

  async function add(e) {
    e.preventDefault()
    const em = email.trim().toLowerCase()
    if (!isEmail(em)) return
    setBusy(true)
    if (await onAdd(em, role)) { setEmail(''); setRole('member') }
    setBusy(false)
  }

  return (
    <Modal open onClose={onClose} width="sm:max-w-lg">
      <ModalHeader title="Thành viên" subtitle={`${project.name} · ${members.length} người`} onClose={onClose} />
      {perm.admin && !members.some((m) => m.email === me) && (
        <div className="mx-5 sm:mx-6 mb-3 flex items-center gap-3 rounded-lg bg-brand-soft px-3 py-2">
          <p className="flex-1 text-[12.5px] text-brand-strong">Bạn đang xem với quyền quản trị viên. Bạn chưa tham gia dự án này nên chưa được giao việc.</p>
          <Button size="sm" variant="primary" onClick={onJoin}>Tham gia</Button>
        </div>
      )}
      <div className="px-5 sm:px-6 pb-2">
        {perm.manage ? (
          <form onSubmit={add} className="flex flex-wrap sm:flex-nowrap gap-2">
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Gmail của người bạn muốn thêm" aria-label="Email"
              className={cx(fieldCls, 'h-9 flex-1 min-w-[200px]')} />
            {perm.admin && (
              <select value={role} onChange={(e) => setRole(e.target.value)} className={cx(selectBare, 'h-9 w-[132px] shrink-0')} aria-label="Vai trò">
                <option value="member">Thành viên</option>
                <option value="lead">Trưởng dự án</option>
              </select>
            )}
            <Button type="submit" variant="primary" disabled={busy || !isEmail(email.trim())}>Thêm</Button>
          </form>
        ) : (
          <p className="rounded-lg bg-subtle px-3 py-2 text-[12.5px] text-muted">Chỉ trưởng dự án hoặc quản trị viên được thêm và bỏ thành viên.</p>
        )}
      </div>

      <ul className="px-3 sm:px-4 py-2 max-h-[52dvh] overflow-y-auto thin-scroll">
        {list.map((m) => {
          const canRemove = perm.admin || (perm.manage && m.email !== me && m.role !== 'lead')
          return (
            <li key={m.email} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-subtle">
              <Avatar email={m.email} name={m.name} size="md" />
              <div className="flex-1 min-w-0 leading-tight">
                <div className="flex items-center gap-1.5 text-[13.5px] font-medium min-w-0"><span className="truncate">{m.name}{m.email === me && <span className="text-muted font-normal"> (bạn)</span>}</span>
                  {admins.includes(m.email) && <Badge tone="dark">Quản trị viên</Badge>}</div>
                <div className="text-[12px] text-muted truncate">{m.email}</div>
              </div>
              {perm.admin ? (
                <select value={m.role} onChange={(e) => onRole(m.email, e.target.value)} aria-label={`Vai trò của ${m.name}`}
                  className={cx(selectBare, 'h-8 w-[124px] shrink-0 text-[12.5px]')}>
                  <option value="member">Thành viên</option>
                  <option value="lead">Trưởng dự án</option>
                </select>
              ) : (
                <Badge tone={m.role === 'lead' ? 'brand' : 'muted'}>{m.role === 'lead' ? 'Trưởng dự án' : 'Thành viên'}</Badge>
              )}
              {perm.manage && (
                <IconButton label={canRemove ? `Bỏ ${m.name} khỏi dự án` : m.role === 'lead' ? 'Chỉ quản trị viên được bỏ trưởng dự án' : 'Bạn không thể tự bỏ mình khỏi dự án'}
                  disabled={!canRemove} onClick={() => onRemove(m)}><X size={16} /></IconButton>
              )}
            </li>
          )
        })}
      </ul>

      <p className="flex items-center gap-1.5 px-5 sm:px-6 pt-2 pb-5 text-[12px] text-ink-2">
        <ShieldCheck size={14} className="text-brand shrink-0" /> Quản trị viên có toàn quyền ở mọi dự án, kể cả khi chỉ tham gia với vai trò thành viên.
      </p>
    </Modal>
  )
}
