'use client'

import { FormEvent, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const configResponse = await fetch('/api/config', { cache: 'no-store' })
      const config = (await configResponse.json()) as { url?: string; key?: string; error?: string }
      if (!configResponse.ok || !config.url || !config.key) {
        throw new Error(config.error ?? 'Supabase runtime configuration is missing.')
      }
      const client = createBrowserClient(config.url, config.key)
      const result = await Promise.race([
        client.auth.signInWithPassword({ email, password }),
        new Promise<never>((_, reject) =>
          window.setTimeout(() => reject(new Error('登入請求逾時，請檢查 Supabase 網路設定後再試。')), 15000),
        ),
      ])
      if (result.error) {
        setError('登入失敗，請檢查帳號與密碼。')
        return
      }
      window.location.assign('/studio')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '登入失敗，請稍後再試。')
    } finally {
      setBusy(false)
    }
  }

  const ownerOnly = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('reason') === 'owner-only'
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg items-center px-5 py-16 sm:px-10">
      <form onSubmit={submit} className="flex w-full flex-col gap-6 border-t border-ink pt-6">
        <div>
          <p className="text-[11px] tracking-[0.2em] text-ink-soft uppercase">LIN Studio</p>
          <h1 className="mt-3 text-4xl font-medium">登入工作室</h1>
        </div>
        {ownerOnly && <p role="alert" className="text-sm text-destructive">此帳號不是 LIN Studio 的管理者。</p>}
        <label className="flex flex-col gap-2 text-sm">
          Email
          <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="h-11 border border-rule px-3" autoComplete="email" />
        </label>
        <label className="flex flex-col gap-2 text-sm">
          密碼
          <input required type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="h-11 border border-rule px-3" autoComplete="current-password" />
        </label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <button disabled={busy} className="motion-button h-11 bg-ink px-5 text-sm tracking-[0.1em] text-white disabled:opacity-50">
          {busy ? '登入中…' : '登入'}
        </button>
      </form>
    </main>
  )
}
