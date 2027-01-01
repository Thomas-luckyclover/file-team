import { Download, FolderClosed, UsersRound, KanbanSquare, LayoutDashboard, Trophy, Lock, LockOpen, Menu as MenuIcon, MoreHorizontal, PenLine, Search, Trash2, UserPlus, X } from 'lucide-react'
import { AvatarStack, Badge, IconButton, Menu, cx, fieldCls } from './ui'

export const TABS = [
  ['tasks', 'Công việc', KanbanSquare],
  ['files', 'Tệp', FolderClosed],
  ['dashboard', 'Tổng quan', LayoutDashboard],
  ['meet', 'Họp nhóm', UsersRound],
  ['contrib', 'Đóng góp', Trophy],
]
const SEARCHABLE = ['tasks', 'files']

const SEAT = { lead: 'Trưởng dự án', member: 'Thành viên' }

export default function ProjectHeader({ project, people, perm, isMember, tab, setTab, q, setQ, counts, onMenu, onMembers, onRename, onLock, onDelete, onZip }) {
  return (
    <header className="panel rounded-2xl shrink-0">
      <div className="flex items-center gap-3 px-3 sm:px-5 pt-3 sm:pt-4">
        <IconButton label="Mở menu" className="lg:hidden -ml-1" onClick={onMenu}><MenuIcon size={19} /></IconButton>
        <span className="hidden sm:grid shrink-0 h-9 min-w-9 px-1.5 place-items-center rounded-lg bg-brand text-white text-[12px] font-bold tracking-wide">{project.code}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-[17px] sm:text-[19px] font-semibold tracking-tight truncate">{project.name}</h1>
            {project.locked && <Badge tone="lock" title="Chỉ quản trị viên và trưởng dự án được sửa"><Lock size={11} />Đang khóa</Badge>}
          </div>
          <div className="flex items-center gap-1.5 mt-0.5 text-[12px] text-muted">
            <span>Vai trò của bạn:</span>
            {perm.admin && <Badge tone="dark">Quản trị viên</Badge>}
            {isMember ? <Badge tone={perm.role === 'lead' ? 'brand' : 'muted'}>{SEAT[perm.role]}</Badge>
              : perm.admin && <span>(chưa tham gia dự án)</span>}
          </div>
        </div>
        <button onClick={onMembers} className="flex items-center gap-2 rounded-lg pl-1 pr-2 h-9 hover:bg-subtle cursor-pointer" title="Thành viên">
          <AvatarStack people={people} max={4} />
          {perm.manage && <UserPlus size={15} className="text-muted hidden sm:block" />}
        </button>
        <Menu trigger={<IconButton label="Tùy chọn dự án"><MoreHorizontal size={18} /></IconButton>} items={[
          { label: 'Thành viên và vai trò', icon: UserPlus, onClick: onMembers },
          { label: 'Tải cả dự án (.zip)', icon: Download, onClick: onZip },
          perm.manage && '-',
          perm.manage && { label: 'Đổi tên dự án', icon: PenLine, onClick: onRename },
          perm.admin && { label: project.locked ? 'Mở khóa dự án' : 'Khóa dự án', icon: project.locked ? LockOpen : Lock, onClick: onLock },
          perm.admin && '-',
          perm.admin && { label: 'Xóa dự án', icon: Trash2, onClick: onDelete, danger: true },
        ]} />
      </div>

      <div className="flex items-end gap-3 px-3 sm:px-5 mt-2">
        <nav className="flex-1 min-w-0 flex gap-0.5 overflow-x-auto no-scrollbar -mb-px [mask-image:linear-gradient(to_right,black_calc(100%-28px),transparent)] lg:[mask-image:none]" role="tablist">
          {TABS.map(([id, label, Icon]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
              className={cx('relative flex items-center gap-1.5 h-10 px-2.5 text-[13.5px] font-medium whitespace-nowrap cursor-pointer transition-colors',
                tab === id ? 'text-ink' : 'text-muted hover:text-ink')}>
              <Icon size={15} className={cx('hidden sm:block', tab === id && 'text-brand')} />{label}
              {counts[id] != null && <span className="text-[11.5px] tabular-nums text-muted font-normal">{counts[id]}</span>}
              {tab === id && <span className="absolute left-1.5 right-1.5 -bottom-px h-0.5 rounded-full bg-brand" />}
            </button>
          ))}
        </nav>
        {SEARCHABLE.includes(tab) && <div className="relative hidden md:block w-56 pb-2">
          <Search size={15} className="absolute left-2.5 top-[10px] text-muted pointer-events-none" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tab === 'files' ? 'Tìm tệp' : 'Tìm việc'} aria-label="Tìm"
            className={cx(fieldCls, 'w-full h-8 pl-8 pr-7 text-[13px] bg-subtle border-transparent')} />
          {q && <button aria-label="Xóa nội dung tìm" onClick={() => setQ('')} className="absolute right-2 top-[9px] text-muted hover:text-ink cursor-pointer"><X size={14} /></button>}
        </div>}
      </div>
    </header>
  )
}

export function MobileSearch({ q, setQ, placeholder }) {
  return (
    <div className="relative md:hidden">
      <Search size={15} className="absolute left-2.5 top-[10px] text-muted pointer-events-none" />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label="Tìm" className={cx(fieldCls, 'w-full h-9 pl-8')} />
    </div>
  )
}

