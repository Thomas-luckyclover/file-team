import { useEffect, useRef, useState } from 'react'
import { Download, History, Lock, LockOpen, Pencil, RotateCcw, StickyNote, Trash2, UploadCloud } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '../lib/api'
import { MAX_BYTES, errText, fmtAgo, fmtFull, fmtSize } from '../lib/utils'
import { Badge, Button, FileIcon, IconButton, Modal, ModalHeader, Spinner, cx } from './ui'

export default function FileDrawer({ file, group, groups, L, canManage, nameOf = (e) => e, onClose, run, onDownload, onMove, ask }) {
  const [versions, setVersions] = useState(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const input = useRef(null)
  const fid = file?.id, cur = file?.current_version

  useEffect(() => { setNote(file?.note || '') }, [fid, file?.note])
  useEffect(() => {
    if (!fid) return
    let alive = true
    setVersions(null)
    api.listVersions(fid).then((v) => alive && setVersions(v)).catch((e) => toast.error(errText(e)))
    return () => { alive = false }
  }, [fid, cur])

  if (!file) return <Modal open={false} />
  const locked = L.fLocked(file)
  const canEdit = L.can(locked)
  const latest = versions?.find((v) => v.version === file.current_version)
  const lockReason = file.locked ? 'Tệp này đang khóa.' : group?.locked ? 'Nhóm chứa tệp này đang khóa.' : 'Cả dự án đang khóa.'

  async function newVersion(f) {
    if (!f) return
    if (f.size > MAX_BYTES) return toast.error('Tệp lớn hơn 50 MB nên không tải lên được.')
    setBusy(true)
    await run(() => api.addVersion(file, f), `Đã tải lên bản ${file.current_version + 1}`)
    setBusy(false)
  }
  async function rename() {
    const r = await ask({ title: 'Đổi tên tệp', input: 'Tên tệp', value: file.name, okText: 'Lưu' })
    if (r?.text && r.text !== file.name) run(() => api.updateFile(file.id, { name: r.text }))
  }
  async function del() {
    const r = await ask({ title: `Xóa "${file.name}"?`, text: `Cả ${file.current_version} bản của tệp sẽ bị xóa và không khôi phục được.`, okText: 'Xóa tệp', danger: true })
    if (r && await run(() => api.deleteFile(file.id), 'Đã xóa tệp')) onClose()
  }
  async function restore(v) {
    const r = await ask({ title: `Khôi phục bản ${v.version}?`, text: `Bản ${v.version} sẽ được chép thành bản mới nhất (bản ${file.current_version + 1}). Các bản cũ vẫn được giữ.`, okText: 'Khôi phục' })
    if (r) run(() => api.restoreVersion(file, v, file.current_version + 1), `Đã khôi phục thành bản ${file.current_version + 1}`)
  }

  return (
    <Modal open onClose={onClose} side>
      <ModalHeader title={file.name} subtitle={`${group?.name || ''} · ${nameOf(file.updated_by || file.created_by)} cập nhật ${fmtAgo(file.updated_at)}`} onClose={onClose}>
        <FileIcon name={file.name} size="lg" />
      </ModalHeader>

      <div className="px-6 pb-6 space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand">v{file.current_version}</Badge>
          <Badge>{fmtSize(file.size)}</Badge>
          {locked && <Badge tone="lock"><Lock size={11} />Đang khóa</Badge>}
        </div>

        {locked && !canManage && <p className="rounded-lg bg-warn-soft text-warn text-[13px] px-3.5 py-2.5">{lockReason} Bạn vẫn tải về được, nhưng chỉ trưởng dự án hoặc quản trị viên mới sửa được.</p>}

        <div className="grid grid-cols-2 gap-2">
          <Button variant="primary" size="lg" disabled={!latest} onClick={() => onDownload(file, latest, true)}><Download size={17} />Tải về bản mới nhất</Button>
          <Button size="lg" disabled={!canEdit || busy} onClick={() => input.current.click()}>
            {busy ? <Spinner /> : <UploadCloud size={17} />}Tải lên bản mới
          </Button>
          <input ref={input} type="file" hidden onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; newVersion(f) }} />
        </div>

        <section>
          <label htmlFor="tf-note" className="flex items-center gap-1.5 text-[13px] font-semibold text-muted mb-1.5"><StickyNote size={14} />Ghi chú <span className="font-normal">(không bắt buộc)</span></label>
          <textarea id="tf-note" value={note} onChange={(e) => setNote(e.target.value)} disabled={!canEdit} rows={3} maxLength={2000}
            placeholder="Ví dụ: đã sửa theo góp ý của khách, còn thiếu phần kết luận"
            className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-[14px] leading-relaxed outline-none focus:border-brand disabled:bg-subtle resize-y" />
          {note !== (file.note || '') && (
            <div className="flex justify-end gap-2 mt-2">
              <Button variant="ghost" size="sm" onClick={() => setNote(file.note || '')}>Hủy</Button>
              <Button variant="primary" size="sm" onClick={() => run(() => api.updateFile(file.id, { note: note.trim() || null }), 'Đã lưu ghi chú')}>Lưu ghi chú</Button>
            </div>
          )}
        </section>

        <section className="grid sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="block text-[13px] font-semibold text-muted mb-1.5">Thuộc nhóm</span>
            <select value={file.group_id} disabled={!canEdit} onChange={(e) => onMove(file, groups.find((g) => g.id === e.target.value))}
              className="w-full h-9 rounded-lg border border-line bg-surface px-3 text-[14px] outline-none focus:border-brand disabled:bg-subtle">
              {groups.map((g) => <option key={g.id} value={g.id} disabled={g.id !== file.group_id && !L.can(L.gLocked(g))}>{g.name}{L.gLocked(g) ? ' (đang khóa)' : ''}</option>)}
            </select>
          </label>
          <div>
            <span className="block text-[13px] font-semibold text-muted mb-1.5">Ngày tạo</span>
            <div className="h-9 flex items-center text-[14px]">{fmtFull(file.created_at)} · {nameOf(file.created_by)}</div>
          </div>
        </section>

        <section>
          <h4 className="flex items-center gap-1.5 text-[13px] font-semibold text-muted mb-2"><History size={14} />Các bản đã tải lên</h4>
          {!versions ? <div className="text-sm text-muted flex items-center gap-2 py-3"><Spinner />Đang tải…</div> : (
            <ol className="relative border-l-2 border-line ml-2 space-y-1">
              {versions.map((v) => {
                const isCur = v.version === file.current_version
                return (
                  <li key={v.id || v.version} className="relative pl-5 py-2">
                    <span className={cx('absolute -left-[7px] top-4 size-3 rounded-full ring-4 ring-surface', isCur ? 'bg-brand' : 'bg-line')} />
                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 text-[14.5px]">
                          <span className="font-semibold">v{v.version}</span>
                          {isCur && <Badge tone="brand">Đang dùng</Badge>}
                          <span className="text-muted text-[13px]">{fmtSize(v.size)}</span>
                        </div>
                        <div className="text-xs text-muted mt-0.5">{fmtFull(v.created_at)} · {nameOf(v.uploaded_by)}{v.original_name && v.original_name !== file.name ? ` · ${v.original_name}` : ''}</div>
                      </div>
                      <IconButton label={`Tải bản ${v.version}`} onClick={() => onDownload(file, v, false)}><Download size={16} /></IconButton>
                      {!isCur && canEdit && <IconButton label={`Khôi phục bản ${v.version}`} onClick={() => restore(v)}><RotateCcw size={16} /></IconButton>}
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </section>

        <section className="flex flex-wrap gap-2 pt-4 border-t border-line">
          <Button variant="ghost" disabled={!canEdit} onClick={rename}><Pencil size={16} />Đổi tên</Button>
          {canManage && (
            <Button variant="ghost" onClick={() => run(() => api.updateFile(file.id, { locked: !file.locked }), file.locked ? 'Đã mở khóa tệp' : 'Đã khóa tệp')}>
              {file.locked ? <LockOpen size={16} /> : <Lock size={16} />}{file.locked ? 'Mở khóa tệp' : 'Khóa tệp'}
            </Button>
          )}
          <div className="flex-1" />
          <Button variant="danger-ghost" disabled={!canEdit} onClick={del}><Trash2 size={16} />Xóa tệp</Button>
        </section>
      </div>
    </Modal>
  )
}
