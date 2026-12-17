'use client'

import { FormEvent, useState } from 'react'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'

export function SetPasswordForm() {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setError('')
    if (password !== confirmation) { setError('兩次輸入的密碼不一致。'); return }
    if (password.length < 8) { setError('密碼至少需要 8 個字元。'); return }
    setBusy(true)
    try {
      const { error: updateError } = await createSupabaseBrowserClient().auth.updateUser({ password })
      if (updateError) throw updateError
      setDone(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '設定密碼失敗，請重新開啟邀請連結。')
    } finally { setBusy(false) }
  }

  return <main className="mx-auto flex min-h-screen w-full max-w-lg items-center px-5 py-16 sm:px-10"><section className="w-full border-t border-ink pt-6">
    <p className="text-[11px] tracking-[0.2em] text-ink-soft uppercase">LIN Studio</p>
    <h1 className="mt-3 text-4xl font-medium">設定登入密碼</h1>
    {done ? <div className="mt-6 space-y-4"><p role="status">密碼已設定完成，請使用 Email 和新密碼登入。</p><a className="underline" href="/login">前往登入</a></div> : <form onSubmit={submit} className="mt-6 flex flex-col gap-5">
      <label className="flex flex-col gap-2 text-sm">新密碼<input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} className="h-11 border border-rule px-3" /></label>
      <label className="flex flex-col gap-2 text-sm">確認新密碼<input required minLength={8} type="password" autoComplete="new-password" value={confirmation} onChange={e => setConfirmation(e.target.value)} className="h-11 border border-rule px-3" /></label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <button disabled={busy} className="motion-button h-11 bg-ink px-5 text-sm tracking-[0.1em] text-white disabled:opacity-50">{busy ? '儲存中…' : '設定密碼'}</button>
    </form>}
  </section></main>
}
