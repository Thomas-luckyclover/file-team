import { createClient } from '@supabase/supabase-js'
import { rand } from './utils'

const BUCKET = 'team-files'
const DENIED = 'row-level security: not_allowed'

export function createSupabaseApi(url, key) {
  const sb = createClient(url, key)
  const ok = ({ data, error }) => { if (error) throw error; return data }
  const one = (res) => { const d = ok(res); if (!d || (Array.isArray(d) && !d.length)) throw new Error(DENIED); return Array.isArray(d) ? d[0] : d }
  const chunks = (arr, n = 100) => { const out = []; for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n)); return out }
  const myEmail = async () => (await sb.auth.getSession()).data.session?.user?.email?.toLowerCase() || ''

  async function versionsFor(fileIds) {
    const all = []
    for (const c of chunks(fileIds)) all.push(...ok(await sb.from('file_versions').select('*').in('file_id', c)))
    return all
  }
  async function removeStorage(fileIds) {
    if (!fileIds.length) return
    const paths = [...new Set((await versionsFor(fileIds)).map((v) => v.storage_path))]
    for (const c of chunks(paths)) ok(await sb.storage.from(BUCKET).remove(c))
  }
  async function putVersion(f, file, v) {
    const path = `${f.project_id}/${f.id}/v${v}-${rand()}`
    ok(await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false }))
    const ins = await sb.from('file_versions').insert({ file_id: f.id, version: v, storage_path: path, original_name: file.name, size: file.size, mime: file.type || '' })
    if (ins.error) { await sb.storage.from(BUCKET).remove([path]); throw ins.error }
    one(await sb.from('files').update({ current_version: v, size: file.size, mime: file.type || '' }).eq('id', f.id).select())
  }

  return {
    demo: false,
    async getUser() { const { data } = await sb.auth.getSession(); return data.session?.user ?? null },
    onAuth(cb) { const { data } = sb.auth.onAuthStateChange((_e, s) => cb(s?.user ?? null)); return () => data.subscription.unsubscribe() },
    async signIn(email, password) { ok(await sb.auth.signInWithPassword({ email, password })) },
    async signUp(email, password) { const d = ok(await sb.auth.signUp({ email, password })); return !!d.session },
    async signOut() { await sb.auth.signOut() },
    async myRole() { const { data } = await sb.rpc('my_role'); return data || 'member' },

    async listProfiles() { return ok(await sb.from('profiles').select('*')) },
    async saveProfile(name) { ok(await sb.from('profiles').upsert({ email: await myEmail(), name })) },

    async listProjects() {
      const [projects, admin, email] = await Promise.all([
        sb.from('projects').select('*').order('created_at').then(ok),
        sb.rpc('is_admin').then(ok),
        myEmail(),
      ])
      const mine = ok(await sb.from('project_members').select('project_id, role').eq('email', email))
      const roles = Object.fromEntries(mine.map((m) => [m.project_id, m.role]))
      return projects.map((p) => ({ ...p, my_role: admin ? 'admin' : roles[p.id] || 'member', member_role: roles[p.id] || null }))
    },
    async createProject(name, code, groups) {
      const p = one(await sb.from('projects').insert({ name, code }).select())
      if (groups?.length) ok(await sb.from('groups').insert(groups.map((g, i) => ({ ...g, project_id: p.id, position: i }))))
      return p
    },
    async updateProject(id, patch) { one(await sb.from('projects').update(patch).eq('id', id).select()) },
    async deleteProject(id, fileIds) { await removeStorage(fileIds); one(await sb.from('projects').delete().eq('id', id).select()) },

    async listAdmins() { return ok(await sb.from('admins').select('email')).map((a) => a.email) },
    async listMembers(pid) { return ok(await sb.from('project_members').select('*').eq('project_id', pid).order('created_at')) },
    async addMember(pid, email, role = 'member') { ok(await sb.from('project_members').insert({ project_id: pid, email: email.toLowerCase(), role })) },
    async setMemberRole(pid, email, role) { one(await sb.from('project_members').update({ role }).eq('project_id', pid).eq('email', email).select()) },
    async removeMember(pid, email) { one(await sb.from('project_members').delete().eq('project_id', pid).eq('email', email).select()) },

    async listGroups(pid) { return ok(await sb.from('groups').select('*').eq('project_id', pid).order('position').order('created_at')) },
    async createGroup(g) { return one(await sb.from('groups').insert(g).select()) },
    async updateGroup(id, patch) { one(await sb.from('groups').update(patch).eq('id', id).select()) },
    async deleteGroup(id, fileIds) { await removeStorage(fileIds); one(await sb.from('groups').delete().eq('id', id).select()) },

    async listFiles(pid) { return ok(await sb.from('files').select('*').eq('project_id', pid).order('updated_at', { ascending: false })) },
    async createFile(file, pid, gid) {
      const row = one(await sb.from('files').insert({ project_id: pid, group_id: gid, name: file.name, size: file.size, mime: file.type || '' }).select())
      try { await putVersion(row, file, 1) } catch (e) { await sb.from('files').delete().eq('id', row.id); throw e }
      return row
    },
    async addVersion(f, file) {
      const cur = one(await sb.from('files').select('current_version').eq('id', f.id))
      await putVersion(f, file, (cur.current_version || 0) + 1)
    },
    async updateFile(id, patch) { one(await sb.from('files').update(patch).eq('id', id).select()) },
    async deleteFile(id) { await removeStorage([id]); one(await sb.from('files').delete().eq('id', id).select()) },
    async listVersions(fid) { return ok(await sb.from('file_versions').select('*').eq('file_id', fid).order('version', { ascending: false })) },
    versionsFor,
    async download(path) { return ok(await sb.storage.from(BUCKET).download(path)) },
    async restoreVersion(f, old, nextVersion) {
      ok(await sb.from('file_versions').insert({ file_id: f.id, version: nextVersion, storage_path: old.storage_path, original_name: old.original_name, size: old.size, mime: old.mime }))
      one(await sb.from('files').update({ current_version: nextVersion, size: old.size, mime: old.mime }).eq('id', f.id).select())
    },

    async listTasks(pid) { return ok(await sb.from('tasks').select('*').eq('project_id', pid)) },
    async projectScores(pid) { return ok(await sb.rpc('project_scores', { p: pid })) },
    async createTask(t) { return one(await sb.from('tasks').insert(t).select()) },
    async updateTask(id, patch) { one(await sb.from('tasks').update(patch).eq('id', id).select()) },
    async deleteTask(id) { one(await sb.from('tasks').delete().eq('id', id).select()) },

    // Planning Poker
    async listRounds(pid) { return ok(await sb.from('poker_rounds').select('*').eq('project_id', pid).order('created_at', { ascending: false }).limit(30)) },
    async createRound(r) { return one(await sb.from('poker_rounds').insert(r).select()) },
    async updateRound(id, patch) { one(await sb.from('poker_rounds').update(patch).eq('id', id).select()) },
    async deleteRound(id) { one(await sb.from('poker_rounds').delete().eq('id', id).select()) },
    async resetRound(id) {
      ok(await sb.from('poker_votes').delete().eq('round_id', id))
      one(await sb.from('poker_rounds').update({ status: 'voting' }).eq('id', id).select())
    },
    async listVotes(rid) { return ok(await sb.from('poker_votes').select('voter, card').eq('round_id', rid)) },
    async pokerVoters(rid) { return ok(await sb.rpc('poker_voters', { rid })).map((r) => r.voter) },
    async vote(rid, card) { ok(await sb.from('poker_votes').upsert({ round_id: rid, voter: await myEmail(), card }, { onConflict: 'round_id,voter' })) },

    // anonymous retro: cards carry no author
    async listRetros(pid) { return ok(await sb.from('retros').select('*').eq('project_id', pid).order('created_at', { ascending: false }).limit(30)) },
    async createRetro(r) { return one(await sb.from('retros').insert(r).select()) },
    async updateRetro(id, patch) { one(await sb.from('retros').update(patch).eq('id', id).select()) },
    async deleteRetro(id) { one(await sb.from('retros').delete().eq('id', id).select()) },
    async listRetroCards(rid) {
      const [cards, counts] = await Promise.all([
        sb.from('retro_cards').select('*').eq('retro_id', rid).order('created_at').then(ok),
        sb.rpc('retro_counts', { rid }).then(ok),
      ])
      const ids = cards.map((c) => c.id)
      const mine = ids.length ? ok(await sb.from('retro_votes').select('card_id').in('card_id', ids)).map((v) => v.card_id) : []
      const n = Object.fromEntries(counts.map((c) => [c.card_id, Number(c.n)]))
      return cards.map((c) => ({ ...c, votes: n[c.id] || 0, mine: mine.includes(c.id) }))
    },
    async addRetroCard(rid, col, body) { ok(await sb.from('retro_cards').insert({ retro_id: rid, col, body })) },
    async deleteRetroCard(id) { one(await sb.from('retro_cards').delete().eq('id', id).select()) },
    async voteRetroCard(cardId, on) {
      if (on) ok(await sb.from('retro_votes').insert({ card_id: cardId, voter: await myEmail() }))
      else ok(await sb.from('retro_votes').delete().eq('card_id', cardId).eq('voter', await myEmail()))
    },
    subscribeMeet(cb) {
      const ch = sb.channel('team-meet-' + rand())
      ;['poker_rounds', 'poker_votes', 'retros', 'retro_cards', 'retro_votes'].forEach((t) =>
        ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, () => cb(t)))
      ch.subscribe()
      return () => sb.removeChannel(ch)
    },

    subscribe(cb) {
      const ch = sb.channel('team-files-' + rand())
      ;['projects', 'project_members', 'groups', 'files', 'file_versions', 'tasks', 'profiles'].forEach((t) =>
        ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, () => cb(t)))
      ch.subscribe()
      return () => sb.removeChannel(ch)
    },
  }
}
