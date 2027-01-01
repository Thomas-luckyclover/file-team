// In-memory backend used when no Supabase keys are set.
// The GitHub Pages build runs on this, so anyone can try the app.
import { rand } from './utils'

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : rand() + rand() + rand())
const ago = (min) => new Date(Date.now() - min * 60000).toISOString()
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10) }
const DENIED = 'row-level security: not_allowed'

const PEOPLE = {
  'minh.anh@demo.team': 'Minh Anh',
  'linh.chi@demo.team': 'Linh Chi',
  'bao.nam@demo.team': 'Bảo Nam',
  'thao.vy@demo.team': 'Thảo Vy',
  'dang.khoa@demo.team': 'Đăng Khoa',
  'huy@demo.team': 'Quang Huy',
}

// demo only: who you are trying the app as
export const PERSONAS = {
  admin: { email: 'minh.anh@demo.team', label: 'Quản trị', about: 'Minh Anh: quản trị viên, đồng thời là thành viên dự án SPA và CF' },
  lead: { email: 'linh.chi@demo.team', label: 'Trưởng dự án', about: 'Linh Chi: trưởng dự án SPA, thành viên dự án CF' },
  member: { email: 'bao.nam@demo.team', label: 'Thành viên', about: 'Bảo Nam: thành viên dự án SPA' },
}

export function createDemoApi() {
  let role = 'admin'
  const me = { email: PERSONAS.admin.email, id: 'demo-admin' }
  let authCb = null
  const listeners = new Set()
  const meetListeners = new Set()
  const blobs = new Map()
  const db = {
    admins: ['minh.anh@demo.team'],
    profiles: Object.entries(PEOPLE).map(([email, name]) => ({ email, name })),
    projects: [], members: [], groups: [], files: [], versions: [], tasks: [],
    rounds: [], votes: [], retros: [], cards: [], rvotes: [],
  }

  const emit = (t) => setTimeout(() => listeners.forEach((cb) => cb(t)), 0)
  const emitMeet = (t) => setTimeout(() => meetListeners.forEach((cb) => cb(t)), 0)
  const clone = (x) => JSON.parse(JSON.stringify(x))
  const isAdmin = () => db.admins.includes(me.email)
  const proj = (id) => db.projects.find((p) => p.id === id)
  const grp = (id) => db.groups.find((g) => g.id === id)
  const file = (id) => db.files.find((f) => f.id === id)
  const member = (pid, email = me.email) => db.members.find((m) => m.project_id === pid && m.email === email)
  const projectRole = (pid) => {
    if (isAdmin()) return 'admin'
    return member(pid)?.role ?? null
  }
  const canSee = (pid) => !!projectRole(pid)
  const canManage = (pid) => ['admin', 'lead'].includes(projectRole(pid))
  const gLocked = (g) => g.locked || proj(g.project_id)?.locked
  const fLocked = (f) => f.locked || gLocked(grp(f.group_id))
  const guard = (cond) => { if (!cond) throw new Error(DENIED) }
  const fail = (msg) => { throw new Error(msg) }
  const now = () => new Date().toISOString()

  function seedFile(p, g, name, versions, note = '', extra = {}) {
    const f = { id: uid(), project_id: p.id, group_id: g.id, name, note, locked: false, current_version: versions.length,
      size: 0, mime: '', created_by: versions[0][1], created_at: ago(versions[0][0]), updated_by: versions.at(-1)[1], updated_at: ago(versions.at(-1)[0]), ...extra }
    versions.forEach(([min, by, size], i) => {
      const path = `${p.id}/${f.id}/v${i + 1}-${rand()}`
      blobs.set(path, new Blob([`File mau "${name}" phien ban ${i + 1} (ban demo).\n`], { type: 'text/plain' }))
      db.versions.push({ id: uid(), file_id: f.id, version: i + 1, storage_path: path, original_name: name, size, mime: '', uploaded_by: by, created_at: ago(min) })
      f.size = size
    })
    db.files.push(f)
  }

  function seedTask(p, title, status, priority, assignee, due, extra = {}) {
    p.task_seq += 1
    const lead = db.members.find((m) => m.project_id === p.id && m.role === 'lead')?.email || 'minh.anh@demo.team'
    db.tasks.push({ id: uid(), project_id: p.id, number: p.task_seq, title, description: extra.description || '', status, priority,
      assignee, due_date: due == null ? null : day(due), position: p.task_seq, created_by: lead,
      created_at: ago(6000 - p.task_seq * 200), updated_at: ago(60), done_at: status === 'done' ? ago(extra.doneAgo ?? 1440) : null,
      difficulty: extra.diff || 'medium', approved_by: status === 'done' ? lead : null, review_note: extra.note || '' })
  }

  ;(function seed() {
    const P = (name, code, locked = false) => { const p = { id: uid(), name, code, task_seq: 0, locked, created_by: me.email, created_at: ago(9000) }; db.projects.push(p); return p }
    const p1 = P('App đặt lịch spa', 'SPA')
    const p2 = P('Website quán cà phê', 'CF')
    const p3 = P('App học từ vựng', 'TV', true)
    const M = (p, email, r = 'member') => db.members.push({ project_id: p.id, email, role: r, added_by: me.email, created_at: ago(8000) })
    M(p1, 'minh.anh@demo.team'); M(p1, 'linh.chi@demo.team', 'lead'); M(p1, 'bao.nam@demo.team'); M(p1, 'thao.vy@demo.team'); M(p1, 'dang.khoa@demo.team')
    M(p2, 'minh.anh@demo.team'); M(p2, 'huy@demo.team', 'lead'); M(p2, 'linh.chi@demo.team')
    M(p3, 'huy@demo.team', 'lead')

    const G = (p, name, color, i, locked = false) => { const g = { id: uid(), project_id: p.id, name, color, position: i, locked, created_at: ago(8000 - i) }; db.groups.push(g); return g }
    const a = G(p1, 'Tài liệu', '#2563eb', 0), b = G(p1, 'Thiết kế', '#db2777', 1), c = G(p1, 'Cơ sở dữ liệu', '#0d9488', 2), d = G(p1, 'Mã nguồn', '#7c3aed', 3), e = G(p1, 'Bàn giao', '#d97706', 4, true)
    seedFile(p1, a, 'SRS_DatLichSpa.docx', [[4300, 'linh.chi@demo.team', 182000], [2100, 'minh.anh@demo.team', 196400], [95, 'bao.nam@demo.team', 204800]], 'Bản 3 thêm luồng hủy lịch và hoàn cọc, đang chờ khách duyệt.')
    seedFile(p1, a, 'KhaoSat_NguoiDung.pdf', [[3000, 'thao.vy@demo.team', 2900000], [1400, 'thao.vy@demo.team', 2950000]], 'Tổng hợp kết quả 12 buổi phỏng vấn.')
    seedFile(p1, a, 'BienBan_Hop_1612.md', [[700, 'linh.chi@demo.team', 3400]], 'Chốt ngày demo 22/12.')
    seedFile(p1, b, 'Wireframe_DatLich.fig', [[2600, 'dang.khoa@demo.team', 8100000], [900, 'dang.khoa@demo.team', 8400000], [10, 'dang.khoa@demo.team', 8800000]], 'Đã cập nhật luồng chọn giờ.')
    seedFile(p1, b, 'UI_Kit.fig', [[1900, 'dang.khoa@demo.team', 5100000], [1300, 'thao.vy@demo.team', 5300000]])
    seedFile(p1, c, 'ERD_v2.png', [[2500, 'bao.nam@demo.team', 640000], [1200, 'bao.nam@demo.team', 702000]])
    seedFile(p1, c, 'schema.sql', [[1100, 'bao.nam@demo.team', 18200], [240, 'bao.nam@demo.team', 21400]], 'Thêm bảng booking_slots.')
    seedFile(p1, d, 'API_DatLich.xlsx', [[600, 'bao.nam@demo.team', 96000], [180, 'bao.nam@demo.team', 98000]], 'Danh sách API và tình trạng từng cái.')
    seedFile(p1, d, 'TestCase_Sprint4.xlsx', [[1500, 'thao.vy@demo.team', 128000]])
    seedFile(p1, e, 'BanGiao_v1.pdf', [[60, 'linh.chi@demo.team', 2900000]], 'Bản đã gửi khách, không sửa nữa.', { locked: true })
    const r1 = G(p2, 'Menu', '#0891b2', 0), r2 = G(p2, 'Ảnh', '#475569', 1)
    seedFile(p2, r1, 'Menu_2026.docx', [[2000, 'huy@demo.team', 88000]])
    seedFile(p2, r2, 'Anh_quan.zip', [[4000, 'huy@demo.team', 12000000]])
    const s1 = G(p3, 'Tài liệu', '#e11d48', 0)
    seedFile(p3, s1, 'DeCuong.pdf', [[2900, 'huy@demo.team', 210000]])

    seedTask(p1, 'Phỏng vấn chủ spa về quy trình nhận lịch', 'done', 'medium', 'thao.vy@demo.team', -11, { doneAgo: 12 * 1440, diff: 'medium' })
    seedTask(p1, 'Lên danh sách tính năng bản đầu', 'done', 'high', 'linh.chi@demo.team', -10, { doneAgo: 10 * 1440, diff: 'complex' })
    seedTask(p1, 'Gom ảnh tham khảo cho giao diện', 'done', 'low', 'dang.khoa@demo.team', -9, { doneAgo: 9 * 1440, diff: 'easy' })
    seedTask(p1, 'Dựng repo và môi trường lập trình', 'done', 'medium', 'minh.anh@demo.team', -7, { doneAgo: 8 * 1440, diff: 'medium' })
    seedTask(p1, 'Phân quyền tài khoản nhân viên spa', 'done', 'high', 'minh.anh@demo.team', -4, { doneAgo: 4 * 1440, diff: 'very_complex' })
    seedTask(p1, 'Tìm hiểu 5 spa đã có hệ thống đặt lịch', 'done', 'medium', 'thao.vy@demo.team', -6, { doneAgo: 7 * 1440, diff: 'easy' })
    seedTask(p1, 'Sơ đồ luồng người dùng', 'done', 'low', 'bao.nam@demo.team', -3, { doneAgo: 3 * 1440, diff: 'medium' })
    seedTask(p1, 'Chốt sơ đồ dữ liệu và bảng booking_slots', 'done', 'high', 'bao.nam@demo.team', -2, { doneAgo: 2 * 1440, diff: 'complex' })
    seedTask(p1, 'Wireframe màn chọn giờ', 'done', 'high', 'dang.khoa@demo.team', -1, { doneAgo: 1440, diff: 'complex' })
    seedTask(p1, 'Viết tài liệu yêu cầu phần hủy lịch', 'done', 'medium', 'linh.chi@demo.team', 0, { doneAgo: 300, diff: 'medium' })
    seedTask(p1, 'Làm bản mẫu trang xác nhận lịch hẹn', 'review', 'high', 'thao.vy@demo.team', -2, { description: 'Gửi link Figma cho khách xem trước thứ Sáu.', diff: 'complex' })
    seedTask(p1, 'Bộ icon cho danh mục dịch vụ', 'review', 'low', 'dang.khoa@demo.team', 3, { diff: 'easy' })
    seedTask(p1, 'Luồng chọn giờ và nhân viên', 'doing', 'high', 'minh.anh@demo.team', 2, { description: 'Mỗi khung giờ 30 phút, khóa khung giờ khi đã có người đặt.', diff: 'very_complex' })
    seedTask(p1, 'Tích hợp form đặt lịch với API', 'doing', 'medium', 'bao.nam@demo.team', 5, { diff: 'complex', note: 'Còn thiếu trường hợp khung giờ vừa bị người khác đặt. Bạn bổ sung rồi gửi lại nhé.' })
    seedTask(p1, 'Gửi email xác nhận sau khi khách đặt lịch', 'doing', 'medium', 'linh.chi@demo.team', -1, { diff: 'medium' })
    seedTask(p1, 'Wireframe trang đặt lịch trên mobile', 'todo', 'high', 'linh.chi@demo.team', 1, { diff: 'complex' })
    seedTask(p1, 'Viết nội dung trang dịch vụ', 'todo', 'medium', 'thao.vy@demo.team', 4, { diff: 'easy' })
    seedTask(p1, 'Viết kịch bản kiểm thử luồng hủy lịch', 'todo', 'medium', 'bao.nam@demo.team', 6, { diff: 'medium' })
    seedTask(p1, 'Cho phép khách đổi lịch đã xác nhận', 'todo', 'high', null, null, { description: 'Kiểm tra lịch trống và báo cho spa.', diff: 'very_complex' })
    seedTask(p1, 'Duyệt bảng giá dịch vụ', 'review', 'medium', 'minh.anh@demo.team', -1, { diff: 'easy' })
    seedTask(p2, 'Chụp ảnh menu mới', 'doing', 'medium', 'huy@demo.team', 2, { diff: 'medium' })
    seedTask(p2, 'Viết mô tả món cho trang menu', 'todo', 'low', 'linh.chi@demo.team', 3, { diff: 'easy' })
    seedTask(p2, 'Trang menu', 'todo', 'medium', 'minh.anh@demo.team', 7, { diff: 'complex' })
    // a poker round that is still open and one already decided
    const tOpen = db.tasks.find((t) => t.project_id === p1.id && t.title.startsWith('Cho phép khách đổi lịch'))
    const rOpen = { id: uid(), project_id: p1.id, task_id: tOpen?.id || null, topic: tOpen?.title || 'Đổi lịch', status: 'voting', result: null, created_by: 'linh.chi@demo.team', created_at: ago(40), revealed_at: null }
    const tDone = db.tasks.find((t) => t.project_id === p1.id && t.title.startsWith('Luồng chọn giờ'))
    const rDone = { id: uid(), project_id: p1.id, task_id: tDone?.id || null, topic: tDone?.title || 'Chọn giờ', status: 'revealed', result: 'very_complex', created_by: 'linh.chi@demo.team', created_at: ago(3000), revealed_at: ago(2990) }
    db.rounds.push(rOpen, rDone)
    ;[['thao.vy@demo.team', '8'], ['dang.khoa@demo.team', '4']].forEach(([voter, card]) => db.votes.push({ round_id: rOpen.id, voter, card, updated_at: ago(30) }))
    ;[['minh.anh@demo.team', '8'], ['linh.chi@demo.team', '8'], ['bao.nam@demo.team', '4'], ['thao.vy@demo.team', '8']].forEach(([voter, card]) => db.votes.push({ round_id: rDone.id, voter, card, updated_at: ago(2995) }))
    const rt = { id: uid(), project_id: p1.id, title: 'Góp ý tuần này', status: 'open', created_by: 'linh.chi@demo.team', created_at: ago(300) }
    db.retros.push(rt)
    ;[['good', 'Chốt ERD sớm nên phần code đỡ phải sửa', 3], ['good', 'Họp ngắn, đúng giờ', 2], ['bad', 'Khách góp ý qua nhiều kênh, dễ sót', 4],
      ['bad', 'Việc giao sát hạn quá', 1], ['action', 'Gom góp ý của khách vào một tệp chung', 3]].forEach(([col, body, n], i) => {
      const c = { id: uid(), retro_id: rt.id, col, body, created_at: ago(280 - i * 10) }
      db.cards.push(c)
      Object.keys(PEOPLE).slice(1, 1 + n).forEach((voter) => db.rvotes.push({ card_id: c.id, voter }))
    })
  })()

  async function putVersion(f, fileObj, v) {
    const path = `${f.project_id}/${f.id}/v${v}-${rand()}`
    blobs.set(path, fileObj)
    db.versions.push({ id: uid(), file_id: f.id, version: v, storage_path: path, original_name: fileObj.name, size: fileObj.size, mime: fileObj.type || '', uploaded_by: me.email, created_at: now() })
    Object.assign(f, { current_version: v, size: fileObj.size, mime: fileObj.type || '', updated_at: now(), updated_by: me.email })
  }
  const dropFiles = (pred) => {
    const ids = db.files.filter(pred).map((f) => f.id)
    db.versions = db.versions.filter((v) => !ids.includes(v.file_id))
    db.files = db.files.filter((f) => !ids.includes(f.id))
  }
  const wait = () => new Promise((r) => setTimeout(r, 120))
  const inProject = (pid, email) => db.members.some((m) => m.project_id === pid && m.email === email) || db.admins.includes(email)

  function checkAssignee(pid, email) {
    if (email && !inProject(pid, email)) fail('Người này chưa ở trong dự án')
  }

  return {
    demo: true,
    personas: PERSONAS,
    get role() { return role },
    setRole(r) {
      role = r; me.email = PERSONAS[r].email; me.id = 'demo-' + r
      authCb?.({ ...me })
    },
    async getUser() { return { ...me } },
    onAuth(cb) { authCb = cb; return () => { authCb = null } },
    async listAdmins() { return [...db.admins] },
    async signIn() {}, async signUp() { return true }, async signOut() {},
    async myRole() { return isAdmin() ? 'admin' : 'member' },

    async listProfiles() { return clone(db.profiles) },
    async saveProfile(name) { const p = db.profiles.find((x) => x.email === me.email); if (p) p.name = name; else db.profiles.push({ email: me.email, name }); emit('profiles') },

    async listProjects() {
      return clone(db.projects.filter((p) => canSee(p.id)).map((p) => ({ ...p, my_role: projectRole(p.id), member_role: member(p.id)?.role ?? null })))
    },
    async createProject(name, code, groups) {
      guard(isAdmin())
      const p = { id: uid(), name, code, task_seq: 0, locked: false, created_by: me.email, created_at: now() }
      db.projects.push(p)
      ;(groups || []).forEach((g, i) => db.groups.push({ id: uid(), project_id: p.id, position: i, locked: false, created_at: now(), ...g }))
      emit('projects'); return clone(p)
    },
    async updateProject(id, patch) {
      guard(canManage(id)); if ('locked' in patch) guard(isAdmin())
      Object.assign(proj(id), patch); emit('projects')
    },
    async deleteProject(id) {
      guard(isAdmin())
      dropFiles((f) => f.project_id === id)
      db.groups = db.groups.filter((g) => g.project_id !== id)
      db.tasks = db.tasks.filter((t) => t.project_id !== id)
      db.members = db.members.filter((m) => m.project_id !== id)
      db.rounds = db.rounds.filter((r) => r.project_id !== id)
      db.retros = db.retros.filter((r) => r.project_id !== id)
      db.projects = db.projects.filter((p) => p.id !== id); emit('projects')
    },

    async listMembers(pid) { guard(canSee(pid)); return clone(db.members.filter((m) => m.project_id === pid)) },
    async addMember(pid, email, r = 'member') {
      guard(canManage(pid)); if (r === 'lead' && !isAdmin()) fail('Chỉ quản trị viên được chọn trưởng dự án')
      if (member(pid, email)) throw new Error('duplicate key')
      db.members.push({ project_id: pid, email, role: r, added_by: me.email, created_at: now() }); emit('project_members')
    },
    async setMemberRole(pid, email, r) { guard(isAdmin()); member(pid, email).role = r; emit('project_members') },
    async removeMember(pid, email) {
      guard(canManage(pid)); if (member(pid, email)?.role === 'lead' && !isAdmin()) fail('Chỉ quản trị viên được bỏ trưởng dự án')
      db.members = db.members.filter((m) => !(m.project_id === pid && m.email === email)); emit('project_members')
    },

    async listGroups(pid) { return clone(db.groups.filter((g) => g.project_id === pid).sort((a, b) => a.position - b.position)) },
    async createGroup(g) { guard(canManage(g.project_id) || !proj(g.project_id).locked); const row = { id: uid(), locked: false, created_at: now(), ...g }; db.groups.push(row); emit('groups'); return clone(row) },
    async updateGroup(id, patch) { const g = grp(id); const m = canManage(g.project_id); guard(m || !gLocked(g)); if ('locked' in patch) guard(m); Object.assign(g, patch); emit('groups') },
    async deleteGroup(id) { const g = grp(id); guard(canManage(g.project_id) || !(gLocked(g) || db.files.some((f) => f.group_id === id && f.locked))); dropFiles((f) => f.group_id === id); db.groups = db.groups.filter((x) => x.id !== id); emit('groups') },

    async listFiles(pid) { return clone(db.files.filter((f) => f.project_id === pid).sort((a, b) => b.updated_at.localeCompare(a.updated_at))) },
    async createFile(fileObj, pid, gid) {
      guard(canManage(pid) || !gLocked(grp(gid))); await wait()
      const f = { id: uid(), project_id: pid, group_id: gid, name: fileObj.name, note: '', locked: false, current_version: 0, size: 0, mime: '', created_by: me.email, created_at: now(), updated_by: me.email, updated_at: now() }
      db.files.push(f); await putVersion(f, fileObj, 1); emit('files'); return clone(f)
    },
    async addVersion(fRow, fileObj) { const f = file(fRow.id); guard(canManage(f.project_id) || !fLocked(f)); await wait(); await putVersion(f, fileObj, f.current_version + 1); emit('files') },
    async updateFile(id, patch) {
      const f = file(id); const m = canManage(f.project_id)
      guard(m || !fLocked(f)); if ('locked' in patch) guard(m)
      if (patch.group_id && !m) guard(!gLocked(grp(patch.group_id)))
      Object.assign(f, patch, { updated_at: now(), updated_by: me.email }); emit('files')
    },
    async deleteFile(id) { const f = file(id); guard(canManage(f.project_id) || !fLocked(f)); dropFiles((x) => x.id === id); emit('files') },
    async listVersions(fid) { return clone(db.versions.filter((v) => v.file_id === fid).sort((a, b) => b.version - a.version)) },
    async versionsFor(ids) { return clone(db.versions.filter((v) => ids.includes(v.file_id))) },
    async download(path) { await wait(); const b = blobs.get(path); if (!b) throw new Error('Không tìm thấy tệp'); return b },
    async restoreVersion(fRow, old, next) {
      const f = file(fRow.id); guard(canManage(f.project_id) || !fLocked(f))
      db.versions.push({ ...clone(old), id: uid(), version: next, uploaded_by: me.email, created_at: now() })
      Object.assign(f, { current_version: next, size: old.size, updated_at: now(), updated_by: me.email }); emit('files')
    },

    async listTasks(pid) {
      guard(canSee(pid))
      return clone(db.tasks.filter((t) => t.project_id === pid && (canManage(pid) || t.assignee === me.email)))
    },
    async projectScores(pid) {
      guard(canSee(pid))
      return db.tasks.filter((t) => t.project_id === pid && t.status === 'done' && t.assignee)
        .map((t) => ({ assignee: t.assignee, difficulty: t.difficulty, done_at: t.done_at, due_date: t.due_date }))
    },
    async createTask(t) {
      if (!canManage(t.project_id)) fail('Chỉ trưởng dự án hoặc quản trị viên được tạo việc')
      checkAssignee(t.project_id, t.assignee)
      if (t.status === 'done' && !t.assignee) fail('Việc này chưa giao cho ai nên chưa duyệt được')
      const p = proj(t.project_id); p.task_seq += 1
      const row = { id: uid(), description: '', priority: 'medium', difficulty: 'medium', status: 'todo', assignee: null, due_date: null, position: Date.now(), review_note: '',
        ...t, number: p.task_seq, created_by: me.email, created_at: now(), updated_at: now(),
        done_at: t.status === 'done' ? now() : null, approved_by: t.status === 'done' ? me.email : null }
      db.tasks.push(row); emit('tasks'); return clone(row)
    },
    async updateTask(id, patch) {
      const t = db.tasks.find((x) => x.id === id)
      const mgr = t && canManage(t.project_id)
      guard(t && (mgr || (canSee(t.project_id) && t.assignee === me.email)))
      if (!mgr) {
        const locked = ['title', 'assignee', 'difficulty', 'due_date', 'priority', 'review_note']
        if (locked.some((k) => k in patch && patch[k] !== t[k])) fail('Chỉ trưởng dự án được đổi tên việc, người làm, độ khó, hạn và mức ưu tiên')
        if (patch.status === 'done' || (t.status === 'done' && patch.status && patch.status !== 'done')) fail('Chỉ trưởng dự án được duyệt việc')
      }
      if ('assignee' in patch && patch.assignee !== t.assignee) checkAssignee(t.project_id, patch.assignee)
      const next = { ...t, ...patch }
      if (next.status === 'done' && !next.assignee) fail('Việc này chưa giao cho ai nên chưa duyệt được')
      let doneAt = t.done_at, by = t.approved_by
      if (next.status !== 'done') { doneAt = null; by = null } else if (t.status !== 'done') {
        if (next.assignee === me.email && !isAdmin()) fail('Việc của bạn phải do quản trị viên duyệt')
        doneAt = now(); by = me.email
      }
      Object.assign(t, patch, { updated_at: now(), done_at: doneAt, approved_by: by }); emit('tasks')
    },
    async deleteTask(id) { const t = db.tasks.find((x) => x.id === id); guard(t && canManage(t.project_id)); db.tasks = db.tasks.filter((x) => x.id !== id); emit('tasks') },

    // Planning Poker
    async listRounds(pid) { guard(canSee(pid)); return clone(db.rounds.filter((r) => r.project_id === pid).sort((a, b) => b.created_at.localeCompare(a.created_at))) },
    async createRound(r) {
      guard(canManage(r.project_id))
      if (r.task_id && !db.tasks.some((t) => t.id === r.task_id && t.project_id === r.project_id)) fail('Việc này không thuộc dự án')
      const row = { id: uid(), task_id: null, ...r, status: 'voting', result: null, created_by: me.email, created_at: now(), revealed_at: null }
      db.rounds.push(row); emitMeet('poker_rounds'); return clone(row)
    },
    async updateRound(id, patch) {
      const r = db.rounds.find((x) => x.id === id); guard(r && canManage(r.project_id))
      if (patch.status === 'revealed' && r.status !== 'revealed') patch = { ...patch, revealed_at: now() }
      Object.assign(r, patch); emitMeet('poker_rounds')
    },
    async deleteRound(id) { const r = db.rounds.find((x) => x.id === id); guard(r && canManage(r.project_id)); db.rounds = db.rounds.filter((x) => x.id !== id); db.votes = db.votes.filter((v) => v.round_id !== id); emitMeet('poker_rounds') },
    async resetRound(id) {
      const r = db.rounds.find((x) => x.id === id); guard(r && canManage(r.project_id))
      db.votes = db.votes.filter((v) => v.round_id !== id); Object.assign(r, { status: 'voting', result: null, revealed_at: null }); emitMeet('poker_rounds')
    },
    async listVotes(rid) {
      const r = db.rounds.find((x) => x.id === rid); guard(r && canSee(r.project_id))
      return clone(db.votes.filter((v) => v.round_id === rid && (v.voter === me.email || r.status === 'revealed')).map(({ voter, card }) => ({ voter, card })))
    },
    async pokerVoters(rid) { const r = db.rounds.find((x) => x.id === rid); guard(r && canSee(r.project_id)); return db.votes.filter((v) => v.round_id === rid).map((v) => v.voter) },
    async vote(rid, card) {
      const r = db.rounds.find((x) => x.id === rid); guard(r && canSee(r.project_id) && r.status === 'voting')
      const v = db.votes.find((x) => x.round_id === rid && x.voter === me.email)
      if (v) Object.assign(v, { card, updated_at: now() }); else db.votes.push({ round_id: rid, voter: me.email, card, updated_at: now() })
      emitMeet('poker_votes')
    },

    // anonymous retro
    async listRetros(pid) { guard(canSee(pid)); return clone(db.retros.filter((r) => r.project_id === pid).sort((a, b) => b.created_at.localeCompare(a.created_at))) },
    async createRetro(r) { guard(canManage(r.project_id)); const row = { id: uid(), ...r, status: 'open', created_by: me.email, created_at: now() }; db.retros.push(row); emitMeet('retros'); return clone(row) },
    async updateRetro(id, patch) { const r = db.retros.find((x) => x.id === id); guard(r && canManage(r.project_id)); Object.assign(r, patch); emitMeet('retros') },
    async deleteRetro(id) {
      const r = db.retros.find((x) => x.id === id); guard(r && canManage(r.project_id))
      const ids = db.cards.filter((c) => c.retro_id === id).map((c) => c.id)
      db.rvotes = db.rvotes.filter((v) => !ids.includes(v.card_id)); db.cards = db.cards.filter((c) => c.retro_id !== id); db.retros = db.retros.filter((x) => x.id !== id); emitMeet('retros')
    },
    async listRetroCards(rid) {
      const r = db.retros.find((x) => x.id === rid); guard(r && canSee(r.project_id))
      return clone(db.cards.filter((c) => c.retro_id === rid).map((c) => ({ ...c, votes: db.rvotes.filter((v) => v.card_id === c.id).length, mine: db.rvotes.some((v) => v.card_id === c.id && v.voter === me.email) })))
    },
    async addRetroCard(rid, col, body) { const r = db.retros.find((x) => x.id === rid); guard(r && canSee(r.project_id) && r.status === 'open'); db.cards.push({ id: uid(), retro_id: rid, col, body: body.trim(), created_at: now() }); emitMeet('retro_cards') },
    async deleteRetroCard(id) { const c = db.cards.find((x) => x.id === id); const r = c && db.retros.find((x) => x.id === c.retro_id); guard(r && canManage(r.project_id)); db.cards = db.cards.filter((x) => x.id !== id); db.rvotes = db.rvotes.filter((v) => v.card_id !== id); emitMeet('retro_cards') },
    async voteRetroCard(cardId, on) {
      const c = db.cards.find((x) => x.id === cardId); const r = c && db.retros.find((x) => x.id === c.retro_id); guard(r && canSee(r.project_id) && r.status === 'open')
      db.rvotes = db.rvotes.filter((v) => !(v.card_id === cardId && v.voter === me.email)); if (on) db.rvotes.push({ card_id: cardId, voter: me.email }); emitMeet('retro_votes')
    },
    subscribeMeet(cb) { meetListeners.add(cb); return () => meetListeners.delete(cb) },

    subscribe(cb) { listeners.add(cb); return () => listeners.delete(cb) },
  }
}
