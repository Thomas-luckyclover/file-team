import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Download, Lock, LockOpen, MoreHorizontal, Palette, Plus, StickyNote, Trash2, Upload } from 'lucide-react'
import { fmtAgo, fmtSize } from '../lib/utils'
import { Avatar, FileIcon, IconButton, Menu, cx } from './ui'

const DRAG = 'application/x-tf-file'

export default function Board({ groups, files, q, L, perm, nameOf, onNewGroup, onEditGroup, onMoveGroup, onDeleteGroup, onLockGroup, onUpload, onMoveFile, onOpenFile, onZipGroup }) {
  const term = q.trim().toLowerCase()
  const shown = term ? files.filter((f) => f.name.toLowerCase().includes(term) || (f.note || '').toLowerCase().includes(term)) : files
  const canAddGroup = L.can(L.pLocked)
  return (
    <div className="flex-1 min-h-0 overflow-x-auto overflow-y-hidden thin-scroll snap-x snap-mandatory sm:snap-none">
      <div className="h-full flex items-start gap-3 w-max pb-2">
        {groups.map((g, i) => (
          <Column key={g.id} g={g} first={i === 0} last={i === groups.length - 1} L={L} perm={perm} nameOf={nameOf}
            files={shown.filter((f) => f.group_id === g.id)} all={files} term={term}
            onEdit={() => onEditGroup(g)} onMove={(d) => onMoveGroup(g, d)} onDelete={() => onDeleteGroup(g)} onLock={() => onLockGroup(g)}
            onUpload={(list) => onUpload(list, g)} onDropFile={(f) => onMoveFile(f, g)} onOpenFile={onOpenFile} onZip={() => onZipGroup(g)} />
        ))}
        {canAddGroup && (
          <button onClick={onNewGroup}
            className="snap-start w-[min(284px,84vw)] shrink-0 h-12 rounded-2xl border border-dashed border-brand/30 bg-white/35 text-[13.5px] text-brand-strong font-medium flex items-center justify-center gap-1.5 hover:bg-white/70 transition-colors cursor-pointer">
            <Plus size={16} /> Thêm nhóm tệp
          </button>
        )}
        {!groups.length && !canAddGroup && <p className="text-muted p-4">Dự án đang khóa và chưa có nhóm tệp nào.</p>}
      </div>
    </div>
  )
}

function Column({ g, first, last, L, perm, nameOf, files, all, term, onEdit, onMove, onDelete, onLock, onUpload, onDropFile, onOpenFile, onZip }) {
  const input = useRef(null)
  const [over, setOver] = useState(false)
  const locked = L.gLocked(g)
  const canEdit = L.can(locked)
  const count = all.filter((f) => f.group_id === g.id).length

  const onDragOver = (e) => {
    const types = [...e.dataTransfer.types]
    if (!canEdit || !(types.includes('Files') || types.includes(DRAG))) return
    e.preventDefault(); e.dataTransfer.dropEffect = types.includes(DRAG) ? 'move' : 'copy'; setOver(true)
  }
  const onDrop = (e) => {
    e.preventDefault(); setOver(false)
    if (!canEdit) return
    const id = e.dataTransfer.getData(DRAG)
    if (id) { const f = all.find((x) => x.id === id); if (f && f.group_id !== g.id) onDropFile(f); return }
    if (e.dataTransfer.files?.length) onUpload([...e.dataTransfer.files])
  }

  return (
    <section aria-label={`Nhóm ${g.name}`}
      onDragOver={onDragOver} onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(false)} onDrop={onDrop}
      className={cx('lane snap-start w-[min(284px,84vw)] shrink-0 max-h-full flex flex-col rounded-2xl transition-shadow', over && 'ring-2 ring-brand')}>
      <span className="h-1 mx-3 rounded-b-full shrink-0" style={{ background: g.color }} aria-hidden />
      <header className="flex items-center gap-2 pl-3.5 pr-1.5 h-11 shrink-0">
        <span className="size-2.5 rounded-full shrink-0" style={{ background: g.color, boxShadow: `0 0 0 3px ${g.color}2e` }} />
        <h2 className="flex-1 min-w-0 font-semibold text-[13.5px] truncate" title={g.name}>{g.name}</h2>
        {locked && <Lock size={13} className="text-warn shrink-0" aria-label={g.locked ? 'Nhóm đang khóa' : 'Dự án đang khóa'} />}
        <span className="text-[12px] font-semibold text-ink-2 tabular-nums">{count}</span>
        <IconButton label={`Tải cả nhóm ${g.name} thành tệp nén`} onClick={onZip} className="size-7"><Download size={15} /></IconButton>
        <Menu trigger={<IconButton label="Tùy chọn nhóm" className="size-7"><MoreHorizontal size={16} /></IconButton>} items={[
          { label: 'Đổi tên và màu', icon: Palette, onClick: onEdit, disabled: !canEdit },
          { label: 'Dời sang trái', icon: ArrowLeft, onClick: () => onMove(-1), disabled: first || !canEdit },
          { label: 'Dời sang phải', icon: ArrowRight, onClick: () => onMove(1), disabled: last || !canEdit },
          perm.manage && '-',
          perm.manage && { label: g.locked ? 'Mở khóa nhóm' : 'Khóa nhóm', icon: g.locked ? LockOpen : Lock, onClick: onLock },
          '-',
          { label: 'Xóa nhóm', icon: Trash2, onClick: onDelete, danger: true, disabled: !canEdit },
        ]} />
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto thin-scroll px-2 pb-1 space-y-2">
        {files.map((f) => <Card key={f.id} f={f} by={nameOf(f.updated_by || f.created_by)} locked={L.fLocked(f)} canDrag={L.can(L.fLocked(f))} onOpen={() => onOpenFile(f)} />)}
        {!files.length && (
          <div className="rounded-xl border border-dashed border-line-strong/70 px-4 py-6 text-center text-[12.5px] text-muted">
            {term ? 'Không có tệp nào khớp' : canEdit ? 'Kéo tệp vào đây' : 'Chưa có tệp nào'}
          </div>
        )}
      </div>

      {canEdit ? (
        <div className="p-2 pt-1">
          <input ref={input} type="file" multiple hidden onChange={(e) => { const l = [...e.target.files]; e.target.value = ''; if (l.length) onUpload(l) }} />
          <button onClick={() => input.current.click()}
            className="w-full flex items-center justify-center gap-1.5 rounded-lg h-9 text-[13px] font-medium text-muted hover:text-brand-strong hover:bg-white/80 transition-colors cursor-pointer">
            <Upload size={15} /> Tải tệp lên
          </button>
        </div>
      ) : (
        <p className="px-3.5 py-2.5 text-[11.5px] text-muted">{g.locked ? 'Nhóm này đang khóa.' : 'Dự án đang khóa.'} Chỉ trưởng dự án và quản trị viên được sửa.</p>
      )}
    </section>
  )
}

function Card({ f, by, locked, canDrag, onOpen }) {
  return (
    <article draggable={canDrag} onDragStart={(e) => { e.dataTransfer.setData(DRAG, f.id); e.dataTransfer.effectAllowed = 'move' }}
      onClick={onOpen} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen())} tabIndex={0} role="button"
      aria-label={`Mở ${f.name}`}
      className="raise rounded-xl bg-surface p-3 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-brand">
      <div className="flex gap-2.5">
        <FileIcon name={f.name} />
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-1.5">
            <h3 className="flex-1 min-w-0 text-[13.5px] font-medium leading-snug break-words line-clamp-2">{f.name}</h3>
            {locked && <Lock size={12} className="text-warn shrink-0 mt-0.5" aria-label="Đang khóa" />}
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11.5px] text-muted flex-wrap">
            <span className="rounded bg-brand-soft text-brand-strong font-semibold px-1 leading-[18px]">v{f.current_version}</span>
            <span>{fmtSize(f.size)}</span>
          </div>
        </div>
      </div>
      {f.note && (
        <p className="mt-2 flex gap-1.5 rounded-lg bg-subtle px-2 py-1.5 text-[12px] text-ink-2 leading-relaxed">
          <StickyNote size={12} className="shrink-0 mt-[3px] text-muted" /><span className="line-clamp-2">{f.note}</span>
        </p>
      )}
      <div className="mt-2.5 flex items-center gap-1.5 text-[11.5px] text-muted">
        <Avatar email={f.updated_by || f.created_by} name={by} size="xs" className="ring-0" />
        <span className="truncate">{by}</span>
        <span className="ml-auto shrink-0">{fmtAgo(f.updated_at)}</span>
      </div>
    </article>
  )
}
