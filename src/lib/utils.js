export const MAX_BYTES = 50 * 1024 * 1024

export const GROUP_COLORS = ['#2563eb', '#0891b2', '#0d9488', '#65a30d', '#d97706', '#e11d48', '#db2777', '#7c3aed', '#475569']

export const who = (email) => (email || '').split('@')[0] || 'ai đó'

export function fmtSize(b) {
  b = Number(b) || 0
  if (b < 1024) return b + ' B'
  const u = ['KB', 'MB', 'GB']
  let i = -1
  do { b /= 1024; i++ } while (b >= 1024 && i < 2)
  return b.toFixed(b < 10 ? 1 : 0) + ' ' + u[i]
}

const pad = (n) => String(n).padStart(2, '0')

export function fmtAgo(t) {
  const d = new Date(t)
  const s = (Date.now() - d) / 1000
  if (s < 60) return 'vừa xong'
  if (s < 3600) return Math.floor(s / 60) + ' phút trước'
  if (s < 86400) return Math.floor(s / 3600) + ' giờ trước'
  if (s < 86400 * 7) return Math.floor(s / 86400) + ' ngày trước'
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
}

export function fmtFull(t) {
  const d = new Date(t)
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
}

export function extOf(name) {
  const m = /\.([a-z0-9]{1,6})$/i.exec(name || '')
  return m ? m[1].toLowerCase() : ''
}

export function extStyle(ext) {
  const g = (a) => a.includes(ext)
  if (g(['doc', 'docx', 'odt', 'rtf'])) return { bg: '#e8effe', fg: '#1d4ed8' }
  if (g(['xls', 'xlsx', 'csv', 'ods'])) return { bg: '#dcfce7', fg: '#15803d' }
  if (g(['ppt', 'pptx', 'odp', 'key'])) return { bg: '#ffedd5', fg: '#c2410c' }
  if (ext === 'pdf') return { bg: '#fee2e2', fg: '#b91c1c' }
  if (g(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'heic', 'fig', 'psd'])) return { bg: '#f3e8ff', fg: '#7e22ce' }
  if (g(['zip', 'rar', '7z', 'tar', 'gz'])) return { bg: '#fef3c7', fg: '#a16207' }
  if (g(['mp4', 'mov', 'webm', 'mkv', 'mp3', 'wav'])) return { bg: '#fce7f3', fg: '#be185d' }
  if (g(['js', 'jsx', 'ts', 'tsx', 'py', 'java', 'cs', 'cpp', 'c', 'html', 'css', 'sql', 'json', 'md', 'txt', 'xml', 'yml', 'yaml'])) return { bg: '#e2e8f0', fg: '#334155' }
  return { bg: '#f1f5f9', fg: '#64748b' }
}

export const safeName = (n) => (n || 'file').replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').trim() || 'file'

export function versionedName(name, v) {
  const e = extOf(name)
  return e ? `${name.slice(0, -(e.length + 1))} (v${v}).${e}` : `${name} (v${v})`
}

export const rand = () => Math.random().toString(36).slice(2, 10)

export function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

export function errText(e) {
  const m = (e && (e.message || e.error_description || e.error)) || String(e)
  if (/row-level security|violates|not_allowed/i.test(m)) return 'Bạn không làm được việc này: mục đang khóa hoặc bạn không có quyền.'
  if (/Invalid login credentials/i.test(m)) return 'Sai email hoặc mật khẩu.'
  if (/already registered/i.test(m)) return 'Email này đã có tài khoản. Bạn chuyển sang Đăng nhập nhé.'
  if (/maximum allowed size|Payload too large|too large/i.test(m)) return 'Tệp lớn hơn 50 MB nên không tải lên được.'
  if (/Password should be/i.test(m)) return 'Mật khẩu cần có ít nhất 6 ký tự.'
  if (/duplicate key/i.test(m)) return 'Mục này đã có rồi.'
  return m
}

export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s || '')

export const store = {
  get(k) { try { return localStorage.getItem(k) } catch { return null } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch { /* storage blocked */ } },
}

const TINTS = [
  ['#dcf2ea', '#0b5f58'], ['#e3ecfc', '#1f4fb4'], ['#fdebd8', '#9a4506'], ['#f3e6fa', '#74289a'],
  ['#fde6ea', '#ad2340'], ['#e6f3d8', '#3d6912'], ['#e6edf3', '#30475f'], ['#fdf1cc', '#855600'],
]
export function tint(s) {
  let h = 0
  for (const c of s || '') h = (h * 31 + c.charCodeAt(0)) | 0
  const [bg, fg] = TINTS[Math.abs(h) % TINTS.length]
  return { bg, fg }
}

export function initials(s) {
  const parts = (s || '').split('@')[0].replace(/[._-]+/g, ' ').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export const todayStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// whole days from today to a yyyy-mm-dd date (negative = past)
export function daysUntil(date) {
  if (!date) return null
  const [y, m, d] = date.split('-').map(Number)
  const t = new Date(); t.setHours(0, 0, 0, 0)
  return Math.round((new Date(y, m - 1, d) - t) / 86400000)
}

export function fmtDay(date) {
  if (!date) return ''
  const [, m, d] = date.split('-')
  return `${d}/${m}`
}

export function dueLabel(date) {
  const n = daysUntil(date)
  if (n === null) return ''
  if (n === 0) return 'Hôm nay'
  if (n === 1) return 'Ngày mai'
  if (n === -1) return 'Hôm qua'
  return fmtDay(date)
}

// local yyyy-mm-dd for a timestamp
export function dayKey(t) {
  const d = new Date(t)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
// yyyy-mm-dd n days from today (negative = past)
export function dayOffset(n) {
  const d = new Date(); d.setDate(d.getDate() + n)
  return dayKey(d)
}
const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
export function weekday(date) {
  const [y, m, d] = date.split('-').map(Number)
  return WD[new Date(y, m - 1, d).getDay()]
}
// Monday of the week that holds a yyyy-mm-dd date, as yyyy-mm-dd
export function weekStart(date) {
  const [y, m, d] = date.split('-').map(Number)
  const t = new Date(y, m - 1, d)
  t.setDate(t.getDate() - ((t.getDay() + 6) % 7))
  return dayKey(t)
}
export function addDays(date, n) {
  const [y, m, d] = date.split('-').map(Number)
  const t = new Date(y, m - 1, d + n)
  return dayKey(t)
}
