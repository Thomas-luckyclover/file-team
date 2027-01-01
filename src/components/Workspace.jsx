import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { api } from '../lib/api'
import { downloadZip } from '../lib/zip'
import { GROUP_COLORS, MAX_BYTES, errText, safeName, saveBlob, store, versionedName, who } from '../lib/utils'
import { useDialog } from './ui'
import Sidebar from './Sidebar'
import ProjectHeader, { MobileSearch } from './ProjectHeader'
import Board from './Board'
import FileDrawer from './FileDrawer'
import TasksView from './TasksView'
import TaskDialog from './TaskDialog'
import MembersDialog from './MembersDialog'
import EmptyState from './EmptyState'
import DashboardView from './DashboardView'
import ContribView from './ContribView'
import MeetingView from './MeetingView'

const DEFAULT_GROUPS = [
  { name: 'Tài liệu', color: GROUP_COLORS[0] }, { name: 'Thiết kế', color: GROUP_COLORS[6] }, { name: 'Mã nguồn', color: GROUP_COLORS[7] },
]
const codeFrom = (name) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'D').split(/\s+/).filter(Boolean)
  .map((w) => w[0]).join('').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'DA'

export default function Workspace({ user }) {
  const ask = useDialog()
  const me = user.email
  const [isAdmin, setIsAdmin] = useState(false)
  const [projects, setProjects] = useState(null)
  const [profiles, setProfiles] = useState([])
  const [pid, setPid] = useState(() => store.get('tf.pid'))
  const [tab, setTab] = useState(() => store.get('tf.tab') || 'tasks')
  const [groups, setGroups] = useState([])
  const [files, setFiles] = useState([])
  const [tasks, setTasks] = useState([])
  const [members, setMembers] = useState([])
  const [admins, setAdmins] = useState([])
  const [versions, setVersions] = useState([])
  const [scores, setScores] = useState([])
  const [q, setQ] = useState('')
  const [openFileId, setOpenFileId] = useState(null)
  const [taskEdit, setTaskEdit] = useState(null)
  const [membersOpen, setMembersOpen] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const asked = useRef(false)
  const pidRef = useRef(pid)
  pidRef.current = pid

  const project = projects?.find((p) => p.id === pid) || null
  const myRole = members.find((m) => m.email === me)?.role ?? null // my own seat in this project, separate from being admin
  const perm = { admin: isAdmin, manage: isAdmin || myRole === 'lead', role: myRole }

  const names = useMemo(() => Object.fromEntries(profiles.filter((p) => p.name).map((p) => [p.email, p.name])), [profiles])
  const nameOf = useCallback((email) => (email ? names[email] || who(email) : 'Chưa giao'), [names])
  const people = useMemo(() => {
    const list = members.map((m) => ({ ...m, name: nameOf(m.email) }))
    if (isAdmin && !list.some((m) => m.email === me)) list.push({ email: me, role: 'admin', name: nameOf(me) })
    return list
  }, [members, isAdmin, me, nameOf])

  const loadProject = useCallback(async (id = pidRef.current) => {
    if (!id) { setGroups([]); setFiles([]); setTasks([]); setMembers([]); return }
    try {
      const [g, f, t, m] = await Promise.all([api.listGroups(id), api.listFiles(id), api.listTasks(id), api.listMembers(id)])
      if (id !== pidRef.current) return
      setGroups(g); setFiles(f); setTasks(t); setMembers(m)
    } catch (e) { toast.error(errText(e)) }
  }, [])

  const loadAll = useCallback(async () => {
    try {
      const [r, ps, prof, adm] = await Promise.all([api.myRole(), api.listProjects(), api.listProfiles(), api.listAdmins().catch(() => [])])
      setIsAdmin(r === 'admin'); setProjects(ps); setProfiles(prof); setAdmins(adm)
      let id = pidRef.current
      if (!ps.find((p) => p.id === id)) id = ps[0]?.id ?? null
      if (id !== pidRef.current) { pidRef.current = id; setPid(id) }
      await loadProject(id)
    } catch (e) { toast.error(errText(e)) }
  }, [loadProject])

  useEffect(() => { loadAll() }, [loadAll])
  useEffect(() => {
    let t
    const off = api.subscribe(() => { clearTimeout(t); t = setTimeout(loadAll, 300) })
    return () => { clearTimeout(t); off() }
  }, [loadAll])
  const insights = tab === 'dashboard' || tab === 'contrib'
  useEffect(() => {
    if (!insights || !files.length) { setVersions([]); return }
    let live = true
    api.versionsFor(files.map((f) => f.id)).then((v) => live && setVersions(v)).catch(() => {})
    return () => { live = false }
  }, [insights, files])
  useEffect(() => {
    if (tab !== 'contrib' || !pid) { setScores([]); return }
    let live = true
    api.projectScores(pid).then((v) => live && setScores(v)).catch(() => {})
    return () => { live = false }
  }, [tab, pid, tasks])
  useEffect(() => { store.set('tf.pid', pid) }, [pid])
  useEffect(() => { store.set('tf.tab', tab) }, [tab])

  const run = async (fn, okMsg) => {
    try { const r = await fn(); if (okMsg) toast.success(okMsg); await loadAll(); return r ?? true }
    catch (e) { toast.error(errText(e)); await loadAll(); return false }
  }

  /* ----- display name, asked once on first sign-in ----- */
  async function renameMe(first) {
    const r = await ask({ title: first ? 'Bạn muốn hiển thị tên gì?' : 'Đổi tên hiển thị', text: first ? 'Mọi người trong nhóm sẽ thấy tên này trên việc và tệp.' : undefined,
      input: 'Tên hiển thị', value: names[me] || '', placeholder: 'Ví dụ: Minh Anh', okText: 'Lưu' })
    if (r?.text) run(() => api.saveProfile(r.text.slice(0, 60)))
  }
  useEffect(() => {
    if (!projects || asked.current || api.demo) return
    asked.current = true
    if (!names[me]) renameMe(true)
  }, [projects]) // eslint-disable-line react-hooks/exhaustive-deps

  const selectProject = (id) => {
    pidRef.current = id; setPid(id); setQ(''); setOpenFileId(null); setNavOpen(false)
    setGroups([]); setFiles([]); setTasks([]); setMembers([]); loadProject(id)
  }

  /* ----- lock rules (the database enforces the same rules) ----- */
  const L = useMemo(() => {
    const g = (id) => groups.find((x) => x.id === id)
    const pLocked = !!project?.locked
    const gLocked = (grp) => !!(grp && (grp.locked || pLocked))
    const fLocked = (f) => !!(f && (f.locked || gLocked(g(f.group_id))))
    const can = (locked) => perm.manage || !locked
    return { g, pLocked, gLocked, fLocked, can }
  }, [groups, project, perm.manage])

  /* ----- projects ----- */
  async function newProject() {
    const r = await ask({ title: 'Dự án mới', input: 'Tên dự án', placeholder: 'Ví dụ: Website bán hàng',
      input2: 'Mã dự án', hint2: 'Chữ viết tắt in hoa, đứng trước số thứ tự của việc, ví dụ WEB-12. Để trống thì app tự đặt.', placeholder2: 'WEB', upper2: true, max2: 6, okText: 'Tạo dự án' })
    if (!r?.text) return
    const p = await run(() => api.createProject(r.text, r.text2 || codeFrom(r.text), DEFAULT_GROUPS), 'Đã tạo dự án')
    if (p?.id) { selectProject(p.id); setMembersOpen(true) }
  }
  async function renameProject() {
    const r = await ask({ title: 'Đổi tên dự án', input: 'Tên dự án', value: project.name, input2: 'Mã dự án', value2: project.code, upper2: true, max2: 6, okText: 'Lưu' })
    if (r?.text) run(() => api.updateProject(project.id, { name: r.text, code: r.text2 || project.code }))
  }
  async function deleteProject() {
    const r = await ask({ title: `Xóa dự án "${project.name}"?`, text: `Toàn bộ ${files.length} tệp, ${tasks.length} việc và mọi bản cũ sẽ bị xóa, không khôi phục được. Gõ đúng tên dự án để xác nhận.`, input: 'Tên dự án', okText: 'Xóa vĩnh viễn', danger: true })
    if (!r) return
    if (r.text !== project.name) return toast.error('Tên bạn gõ không khớp nên dự án chưa bị xóa.')
    if (await run(() => api.deleteProject(project.id, files.map((f) => f.id)), 'Đã xóa dự án')) selectProject(null)
  }
  const lockProject = () => run(() => api.updateProject(project.id, { locked: !project.locked }), project.locked ? 'Đã mở khóa dự án' : 'Đã khóa dự án')

  /* ----- members ----- */
  const addMember = (email, role) => run(() => api.addMember(project.id, email, role), 'Đã thêm ' + email)
  const setRole = (email, role) => run(() => api.setMemberRole(project.id, email, role), role === 'lead' ? `${nameOf(email)} giờ là trưởng dự án` : `${nameOf(email)} giờ là thành viên`)
  async function removeMember(m) {
    const open = tasks.filter((t) => t.assignee === m.email && t.status !== 'done').length
    const r = await ask({ title: `Bỏ ${nameOf(m.email)} khỏi dự án?`, text: open ? `Người này còn ${open} việc chưa xong. Các việc đó sẽ chuyển về trạng thái chưa giao.` : 'Người này sẽ không xem được dự án nữa.', okText: 'Bỏ khỏi dự án', danger: true })
    if (!r) return
    await Promise.all(tasks.filter((t) => t.assignee === m.email && t.status !== 'done').map((t) => api.updateTask(t.id, { assignee: null }).catch(() => {})))
    run(() => api.removeMember(project.id, m.email), 'Đã bỏ khỏi dự án')
  }

  /* ----- tasks ----- */
  const nextPos = (status) => tasks.filter((t) => t.status === status).reduce((m, t) => Math.max(m, t.position), 0) + 1
  async function saveTask(data) {
    if (taskEdit?.task) return run(() => api.updateTask(taskEdit.task.id, data))
    return run(() => api.createTask({ project_id: project.id, ...data, position: nextPos(data.status) }), 'Đã tạo việc')
  }
  const quickAdd = (title, status) => run(() => api.createTask({ project_id: project.id, title, status, position: nextPos(status) }))
  const createRow = (data) => run(() => api.createTask({ project_id: project.id, ...data, position: nextPos(data.status) }), 'Đã thêm việc')
  function moveTask(t, status, position) {
    if (status === 'done' || t.status === 'done') {
      if (!perm.manage) return toast.error('Chỉ trưởng dự án được duyệt việc. Bạn chuyển việc sang Chờ duyệt để trưởng dự án kiểm tra.')
      if (status === 'done') return approveTask(t)
    }
    setTasks((list) => list.map((x) => (x.id === t.id ? { ...x, status, position } : x)))
    run(() => api.updateTask(t.id, { status, position }))
  }
  const setStatus = (t, status) => moveTask(t, status, nextPos(status))
  async function approveTask(t) {
    if (!t.assignee) { toast.error('Việc này chưa giao cho ai nên chưa duyệt được.'); return false }
    if (t.assignee === me && !isAdmin) { toast.error('Việc của bạn phải do quản trị viên duyệt.'); return false }
    return run(() => api.updateTask(t.id, { status: 'done', review_note: '', position: nextPos('done') }), `Đã duyệt ${project.code}-${t.number}, cộng điểm cho ${nameOf(t.assignee)}`)
  }
  async function returnTask(t) {
    const r = await ask({ title: `Trả lại ${project.code}-${t.number}?`, text: `${nameOf(t.assignee)} sẽ thấy ghi chú này để sửa tiếp.`, input: 'Cần sửa những gì', placeholder: 'Ví dụ: còn thiếu màn hủy lịch', okText: 'Trả lại' })
    if (!r) return false
    return run(() => api.updateTask(t.id, { status: 'doing', review_note: (r.text || 'Chưa đạt, bạn xem lại giúp nhé').slice(0, 500), position: nextPos('doing') }), 'Đã trả lại việc')
  }
  async function deleteTask(t) {
    const r = await ask({ title: `Xóa việc ${project.code}-${t.number}?`, text: t.title, okText: 'Xóa việc', danger: true })
    return r ? run(() => api.deleteTask(t.id), 'Đã xóa việc') : false
  }

  /* ----- groups ----- */
  async function newGroup() {
    const r = await ask({ title: 'Nhóm tệp mới', input: 'Tên nhóm', placeholder: 'Ví dụ: Báo cáo', okText: 'Tạo nhóm', colors: true, color: GROUP_COLORS[groups.length % GROUP_COLORS.length] })
    if (!r?.text) return
    const pos = groups.reduce((m, g) => Math.max(m, g.position), -1) + 1
    run(() => api.createGroup({ project_id: project.id, name: r.text, color: r.color, position: pos }))
  }
  async function editGroup(g) {
    const r = await ask({ title: 'Sửa nhóm tệp', input: 'Tên nhóm', value: g.name, okText: 'Lưu', colors: true, color: g.color })
    if (r?.text) run(() => api.updateGroup(g.id, { name: r.text, color: r.color }))
  }
  async function moveGroup(g, dir) {
    const i = groups.indexOf(g), other = groups[i + dir]
    if (!other) return
    if (!L.can(L.gLocked(other))) return toast.error('Nhóm bên cạnh đang khóa nên không đổi chỗ được.')
    const pa = g.position, pb = other.position === pa ? pa + dir : other.position
    run(() => Promise.all([api.updateGroup(g.id, { position: pb }), api.updateGroup(other.id, { position: pa })]))
  }
  async function deleteGroup(g) {
    const inside = files.filter((f) => f.group_id === g.id)
    if (!perm.manage && inside.some((f) => f.locked)) return toast.error('Nhóm này có tệp đang khóa. Chỉ trưởng dự án hoặc quản trị viên mới xóa được.')
    const r = await ask({ title: `Xóa nhóm "${g.name}"?`, text: inside.length ? `${inside.length} tệp trong nhóm cũng sẽ bị xóa và không khôi phục được.` : 'Nhóm này chưa có tệp nào.', okText: 'Xóa nhóm', danger: true })
    if (r) run(() => api.deleteGroup(g.id, inside.map((f) => f.id)), 'Đã xóa nhóm')
  }
  const lockGroup = (g) => run(() => api.updateGroup(g.id, { locked: !g.locked }), g.locked ? 'Đã mở khóa nhóm' : 'Đã khóa nhóm')

  /* ----- files ----- */
  async function upload(list, g) {
    const big = list.filter((f) => f.size > MAX_BYTES)
    if (big.length) toast.error(`Bỏ qua ${big.length} tệp lớn hơn 50 MB: ${big.map((f) => f.name).join(', ')}`)
    list = list.filter((f) => f.size > 0 && f.size <= MAX_BYTES)
    if (!list.length) return
    const tid = toast.loading('Đang tải lên…')
    let done = 0
    for (let i = 0; i < list.length; i++) {
      const file = list[i]
      toast.loading(`Đang tải lên ${i + 1}/${list.length}: ${file.name}`, { id: tid })
      const same = files.find((f) => f.group_id === g.id && f.name.toLowerCase() === file.name.toLowerCase())
      try {
        if (same) {
          if (!L.can(L.fLocked(same))) { toast.error(`"${file.name}" đã có và đang khóa nên được bỏ qua.`); continue }
          const r = await ask({ title: `"${file.name}" đã có trong nhóm`, text: `Tệp này đang ở bản ${same.current_version}.`,
            choices: [{ label: 'Bỏ qua', value: null }, { label: 'Giữ cả hai tệp', value: 'new' }, { label: `Lưu thành bản ${same.current_version + 1}`, value: 'ver', variant: 'primary' }] })
          if (!r) continue
          if (r.value === 'ver') { await api.addVersion(same, file); done++; continue }
        }
        await api.createFile(file, project.id, g.id); done++
      } catch (e) { toast.error(`${file.name}: ${errText(e)}`) }
    }
    toast.dismiss(tid)
    if (done) toast.success(`Đã tải lên ${done} tệp`)
    loadAll()
  }
  const moveFile = (f, g) => {
    if (!L.can(L.fLocked(f))) return toast.error('Tệp đang khóa nên không chuyển được.')
    run(() => api.updateFile(f.id, { group_id: g.id }), `Đã chuyển sang "${g.name}"`)
  }
  async function downloadVersion(f, v, latest) {
    const tid = toast.loading('Đang tải ' + f.name)
    try { saveBlob(await api.download(v.storage_path), latest ? f.name : versionedName(f.name, v.version)) }
    catch (e) { toast.error(errText(e)) }
    toast.dismiss(tid)
  }
  async function zip(list, name, byGroup) {
    if (!list.length) return toast.error('Không có tệp nào để nén.')
    const tid = toast.loading('Đang chuẩn bị tệp nén…')
    try {
      const skipped = await downloadZip(list, safeName(name) + '.zip', byGroup ? (id) => L.g(id)?.name || 'Khác' : null, (s) => toast.loading(s, { id: tid }))
      toast.success(skipped ? `Đã tải tệp nén, bỏ qua ${skipped} tệp bị lỗi` : 'Đã tải tệp nén', { id: tid })
    } catch (e) { toast.error(errText(e), { id: tid }) }
  }

  const openFile = files.find((f) => f.id === openFileId) || null

  return (
    <div className="h-full flex">
      <Sidebar user={user} myName={names[me]} isAdmin={isAdmin} projects={projects} pid={pid} onSelect={selectProject}
        onNew={newProject} onRename={() => renameMe(false)} open={navOpen} setOpen={setNavOpen} />
      <main className="flex-1 min-w-0 flex flex-col gap-3 p-2 sm:p-3">
        {projects && !project ? (
          <EmptyState isAdmin={isAdmin} email={me} onNew={newProject} onMenu={() => setNavOpen(true)} />
        ) : project ? (
          <>
            <ProjectHeader project={project} people={people} perm={perm} isMember={!!myRole} tab={tab} setTab={(t) => { setTab(t); setQ('') }} q={q} setQ={setQ}
              counts={{ tasks: tasks.filter((t) => t.status !== 'done').length, files: files.length }}
              onMenu={() => setNavOpen(true)} onMembers={() => setMembersOpen(true)} onRename={renameProject} onLock={lockProject}
              onDelete={deleteProject} onZip={() => zip(files, project.name, true)} />
            {tab === 'tasks' ? (
              <TasksView project={project} tasks={tasks} members={people} me={me} perm={perm} isAdmin={isAdmin} q={q} setQ={setQ} nameOf={nameOf}
                onOpen={(t) => setTaskEdit({ task: t })} onCreate={(x) => (typeof x === 'string' ? setTaskEdit({ defaults: { status: x } }) : createRow(x))}
                onQuickAdd={quickAdd} onMove={moveTask} onStatus={setStatus} onApprove={approveTask} onReturn={returnTask} />
            ) : tab === 'dashboard' ? (
              <DashboardView project={project} perm={perm} tasks={tasks} files={files} versions={versions} people={people} me={me} nameOf={nameOf}
                onOpenTask={(t) => setTaskEdit({ task: t })} onOpenFile={(id) => setOpenFileId(id)} onShowTasks={() => { setTab('tasks'); setQ('') }} />
            ) : tab === 'meet' ? (
              <MeetingView project={project} tasks={tasks} people={people} me={me} perm={perm} nameOf={nameOf} ask={ask}
                onSetDifficulty={(t, d) => api.updateTask(t.id, { difficulty: d }).then(() => loadAll())}
                onCreateTask={(d) => setTaskEdit({ defaults: { status: 'todo', ...d } })} />
            ) : tab === 'contrib' ? (
              <ContribView project={project} tasks={tasks} scores={scores} people={people} me={me} admins={admins} perm={perm} nameOf={nameOf} />
            ) : (
              <div className="flex-1 min-h-0 flex flex-col gap-3">
                <MobileSearch q={q} setQ={setQ} placeholder="Tìm tệp" />
                <Board groups={groups} files={files} q={q} L={L} perm={perm} nameOf={nameOf}
                  onNewGroup={newGroup} onEditGroup={editGroup} onMoveGroup={moveGroup} onDeleteGroup={deleteGroup} onLockGroup={lockGroup}
                  onUpload={upload} onMoveFile={moveFile} onOpenFile={(f) => setOpenFileId(f.id)}
                  onZipGroup={(g) => zip(files.filter((f) => f.group_id === g.id), `${project.name} - ${g.name}`, false)} />
              </div>
            )}
          </>
        ) : null}
      </main>

      <FileDrawer file={openFile} group={openFile && L.g(openFile.group_id)} groups={groups} L={L} canManage={perm.manage} nameOf={nameOf}
        onClose={() => setOpenFileId(null)} run={run} onDownload={downloadVersion} onMove={moveFile} ask={ask} />
      {taskEdit && project && (
        <TaskDialog key={taskEdit.task?.id || 'new'} task={taskEdit.task && (tasks.find((t) => t.id === taskEdit.task.id) || taskEdit.task)} defaults={taskEdit.defaults}
          project={project} members={people} me={me} perm={perm} isAdmin={isAdmin} nameOf={nameOf}
          onClose={() => setTaskEdit(null)} onSave={saveTask} onDelete={deleteTask} onApprove={approveTask} onReturn={returnTask} />
      )}
      {membersOpen && project && (
        <MembersDialog project={project} members={members.map((m) => ({ ...m, name: nameOf(m.email) }))} admins={admins} me={me} perm={perm}
          onJoin={() => addMember(me, 'member')} onClose={() => setMembersOpen(false)} onAdd={addMember} onRole={setRole} onRemove={removeMember} />
      )}
    </div>
  )
}
