'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createBlankCocktailDraft } from '@/lib/services/cocktail-service'
import { buttonPrimary } from '@/components/studio/ui'

export function NewCocktailStart() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function createDraft() {
    setPending(true)
    setError('')
    try {
      const id = await createBlankCocktailDraft()
      router.replace(`/studio/${id}`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '無法建立草稿，請稍後再試。')
      setPending(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-[55vh] w-full max-w-[1440px] flex-col items-start justify-center gap-5 px-5 py-16 sm:px-10 lg:px-16">
      <p className="text-sm text-ink-soft">準備好收錄一杯新作品了嗎？</p>
      <button type="button" onClick={createDraft} disabled={pending} className={buttonPrimary}>
        {pending ? '正在準備草稿…' : '建立新作品'}
      </button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </main>
  )
}
