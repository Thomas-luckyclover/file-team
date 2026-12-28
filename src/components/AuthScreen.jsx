import { useState } from 'react'
import { api } from '../lib/api'
import { errText } from '../lib/utils'
import { Button, Field, Logo, Segmented, Spinner, cx, inputCls } from './ui'

export default function AuthScreen() {
  const [mode, setMode] = useState('in')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setMsg(null)
    try {
      if (mode === 'in') await api.signIn(email.trim().toLowerCase(), pw)
      else {
        const hasSession = await api.signUp(email.trim().toLowerCase(), pw)
        if (!hasSession) { setMode('in'); setMsg({ info: true, text: 'Đã tạo tài khoản. Bạn mở email, bấm vào đường link xác nhận rồi quay lại đây để đăng nhập.' }) }
      }
    } catch (err) { setMsg({ text: errText(err) }) }
    setBusy(false)
  }

  return (
    <div className="min-h-full grid place-items-center p-4">
      <div className="w-full max-w-[380px]">
        <div className="flex items-center justify-center gap-2.5 mb-6">
          <Logo size={34} />
          <span className="text-[18px] font-semibold tracking-tight">Mạch Việc</span>
        </div>
        <div className="panel rounded-2xl p-6 sm:p-7">
          <Segmented className="w-full [&>button]:flex-1" value={mode} onChange={(m) => { setMode(m); setMsg(null) }}
            options={[['in', 'Đăng nhập'], ['up', 'Tạo tài khoản']]} />
          <form onSubmit={submit} className="space-y-4 mt-5">
            <Field label="Email" hint={mode === 'up' ? 'Dùng đúng Gmail đã được thêm vào dự án.' : undefined}>
              <input type="email" required autoComplete="email" className={inputCls} placeholder="ten@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label="Mật khẩu">
              <input type="password" required minLength={6} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} className={inputCls} placeholder="Ít nhất 6 ký tự" value={pw} onChange={(e) => setPw(e.target.value)} />
            </Field>
            {msg && <div className={cx('rounded-lg px-3 py-2 text-[13px]', msg.info ? 'bg-brand-soft text-brand-strong' : 'bg-danger-soft text-danger')}>{msg.text}</div>}
            <Button variant="primary" size="lg" className="w-full" disabled={busy}>{busy ? <Spinner /> : mode === 'in' ? 'Đăng nhập' : 'Tạo tài khoản'}</Button>
          </form>
        </div>
      </div>
    </div>
  )
}
