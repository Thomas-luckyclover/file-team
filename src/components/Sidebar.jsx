import { Coffee, Lock, LogOut, MoreHorizontal, PenLine, Plus, X } from 'lucide-react'
import { api } from '../lib/api'
import { Avatar, IconButton, Logo, Menu, Segmented, cx } from './ui'

export const ROLE_LABEL = { admin: 'Quản trị viên', lead: 'Trưởng dự án', member: 'Thành viên' }

export default function Sidebar({ user, myName, isAdmin, projects, pid, onSelect, onNew, onRename, open, setOpen }) {
  const body = (
    <div className="panel h-full flex flex-col rounded-2xl overflow-hidden">
      <div className="flex items-center gap-2.5 px-4 h-14 shrink-0">
        <Logo size={28} />
        <span className="font-semibold text-[15px] tracking-tight flex-1">Mạch Việc</span>
        <IconButton label="Đóng menu" className="lg:hidden -mr-1.5" onClick={() => setOpen(false)}><X size={17} /></IconButton>
      </div>

      {api.demo && (
        <div className="px-3 pb-3">
          <div className="rounded-xl bg-subtle ring-1 ring-line p-2">
            <div className="text-[11px] font-semibold text-muted px-1 pb-1.5">Bản dùng thử: xem với vai trò</div>
            <Segmented className="w-full [&>button]:flex-1 [&>button]:px-1" value={api.role} onChange={(r) => api.setRole(r)}
              options={Object.entries(api.personas).map(([k, p]) => [k, p.label])} />
            <p className="text-[11.5px] text-ink-2 px-1 pt-1.5 leading-snug">{api.personas[api.role].about}</p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between pl-4 pr-2 h-8 shrink-0">
        <span className="text-[12.5px] font-semibold text-muted">Dự án</span>
        {isAdmin && <IconButton label="Tạo dự án" className="size-7" onClick={onNew}><Plus size={16} /></IconButton>}
      </div>

      <nav className="flex-1 min-h-0 overflow-y-auto thin-scroll px-2 pb-2 space-y-0.5">
        {projects?.map((p) => (
          <button key={p.id} onClick={() => onSelect(p.id)} aria-current={p.id === pid ? 'page' : undefined}
            className={cx('w-full flex items-center gap-2.5 rounded-lg px-2 h-9 text-left text-[13.5px] cursor-pointer transition-colors',
              p.id === pid ? 'bg-brand-soft text-brand-strong font-semibold' : 'text-ink-2 hover:bg-subtle hover:text-ink')}>
            <span className={cx('shrink-0 min-w-8 h-5 px-1 rounded-md grid place-items-center text-[10.5px] font-bold tracking-wide',
              p.id === pid ? 'bg-brand text-white' : 'bg-subtle text-ink-2 ring-1 ring-line-strong/70')}>{p.code}</span>
            <span className="flex-1 min-w-0 truncate">{p.name}</span>
            {p.member_role === 'lead' && <span title="Bạn là trưởng dự án" className="shrink-0 text-[10.5px] font-semibold text-brand-strong bg-brand-soft rounded px-1 leading-4">Trưởng</span>}
            {p.locked && <Lock size={13} className="shrink-0 text-warn" aria-label="Đang khóa" />}
          </button>
        ))}
        {projects && !projects.length && (
          <p className="px-2 py-3 text-[12.5px] text-muted leading-relaxed">
            {isAdmin ? 'Chưa có dự án nào.' : 'Bạn chưa được thêm vào dự án nào.'}
          </p>
        )}
      </nav>

      <div className="border-t border-line p-2 shrink-0">
        <a href="#" className="flex items-center gap-2 rounded-lg px-2 h-8 text-[12.5px] text-muted hover:text-ink hover:bg-subtle">
          <Coffee size={14} /> Buy me a coffee
        </a>
        <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 mt-1">
          <Avatar email={user.email} name={myName} size="md" />
          <div className="flex-1 min-w-0 leading-tight">
            <div className="text-[13px] font-semibold truncate">{myName || user.email}</div>
            <div className="text-[11.5px] text-muted truncate">{isAdmin ? 'Quản trị viên' : user.email}</div>
          </div>
          <Menu trigger={<IconButton label="Tài khoản"><MoreHorizontal size={16} /></IconButton>} items={[
            { label: 'Đổi tên hiển thị', icon: PenLine, onClick: onRename },
            !api.demo && '-',
            !api.demo && { label: 'Đăng xuất', icon: LogOut, onClick: () => api.signOut() },
          ]} />
        </div>
      </div>
    </div>
  )

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 p-3 pr-0">{body}</aside>
      {open && (
        <div className="lg:hidden fixed inset-0 z-40 bg-[#0b1f1b]/35 anim-fade" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="h-full w-[min(18rem,86vw)] p-2 anim-slide">{body}</div>
        </div>
      )}
    </>
  )
}
