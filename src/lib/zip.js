import JSZip from 'jszip'
import { api } from './api'
import { extOf, safeName, saveBlob } from './utils'

// files: rows from `files`; groupName(id) -> name, or null for a flat zip
export async function downloadZip(files, zipName, groupName, onProgress) {
  const vers = await api.versionsFor(files.map((f) => f.id))
  const latest = {}
  vers.forEach((v) => { if (!latest[v.file_id] || v.version > latest[v.file_id].version) latest[v.file_id] = v })
  const zip = new JSZip()
  const used = new Set()
  let skipped = 0
  for (let i = 0; i < files.length; i++) {
    const f = files[i]
    onProgress?.(`Đang nén ${i + 1}/${files.length}: ${f.name}`)
    const v = latest[f.id]
    if (!v) { skipped++; continue }
    let blob
    try { blob = await api.download(v.storage_path) } catch { skipped++; continue }
    const base = (groupName ? safeName(groupName(f.group_id)) + '/' : '') + safeName(f.name)
    let name = base, k = 2
    while (used.has(name.toLowerCase())) {
      const e = extOf(base)
      name = e ? `${base.slice(0, -(e.length + 1))} (${k++}).${e}` : `${base} (${k++})`
    }
    used.add(name.toLowerCase())
    zip.file(name, blob)
  }
  const out = await zip.generateAsync({ type: 'blob' }, (m) => onProgress?.(`Đang đóng gói ${Math.round(m.percent)}%`))
  saveBlob(out, zipName)
  return skipped
}
