'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { readImageAsDataUrl } from '@/lib/image'
import { Field, TextInput } from '@/components/studio/editor-fields'
import { buttonOutline, textAction } from '@/components/studio/ui'
import { generateWatercolorForCocktail, removeOriginalPhoto, uploadOriginalPhoto } from '@/lib/services/cocktail-service'

type ImageFieldsProps = {
  cocktailId: string
  originalPhoto: string
  artwork: string
  artworkAlt: string
  artworkError?: string
  onChange: (patch: { originalPhoto?: string; artwork?: string; artworkAlt?: string }) => void
}

export function ImageFields({ cocktailId, originalPhoto, artwork, artworkAlt, artworkError, onChange }: ImageFieldsProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [generating, setGenerating] = useState(false)

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true); setError('')
    try {
      const dataUrl = await readImageAsDataUrl(file)
      const comma = dataUrl.indexOf(',')
      const url = await uploadOriginalPhoto(cocktailId, file.name.replace(/\.[^.]+$/, '.jpg'), 'image/jpeg', dataUrl.slice(comma + 1))
      onChange({ originalPhoto: url })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '圖片上傳失敗。')
    } finally { setBusy(false) }
  }

  async function removeOriginal() {
    setBusy(true); setError('')
    try { await removeOriginalPhoto(cocktailId); onChange({ originalPhoto: '' }) }
    catch (cause) { setError(cause instanceof Error ? cause.message : '圖片移除失敗。') }
    finally { setBusy(false) }
  }

  async function generateWatercolor() {
    setGenerating(true); setError('')
    try {
      const result = await generateWatercolorForCocktail(cocktailId)
      if (!result.success) throw new Error(result.error)
      onChange({ artwork: result.url, artworkAlt: '雞尾酒水彩插畫' })
    } catch (cause) { setError(cause instanceof Error ? cause.message : '水彩生成失敗。') }
    finally { setGenerating(false) }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-8 sm:grid-cols-2">
        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium tracking-[0.04em]">原始照片</p>
          <div className="flex items-start gap-4">
            <div className={cn('relative flex aspect-[4/5] w-28 shrink-0 items-center justify-center overflow-hidden bg-mist text-xs text-ink-soft sm:w-32', error && 'outline outline-1 outline-destructive')}>
              {originalPhoto ? <img src={originalPhoto} alt="" className="size-full object-cover" /> : <span>尚無圖片</span>}
            </div>
            <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
              <input id="field-original-photo" type="file" accept="image/*" onChange={handleFile} className="sr-only" />
              <label htmlFor="field-original-photo" className={cn(buttonOutline, 'h-10 cursor-pointer px-4', busy && 'pointer-events-none opacity-50')}>{busy ? '處理中…' : originalPhoto ? '更換圖片' : '上傳圖片'}</label>
              {originalPhoto && <button type="button" onClick={removeOriginal} className={textAction}>移除</button>}
              <p className="text-xs leading-[1.7] text-ink-soft">{error || '原圖會保存到 Supabase Storage，並可公開訪問。'}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium tracking-[0.04em]">水彩插畫</p>
          <div className={cn('relative flex aspect-[4/5] w-28 items-center justify-center overflow-hidden bg-mist text-xs text-ink-soft sm:w-32', artworkError && 'outline outline-1 outline-destructive')}>
            {artwork ? <img src={artwork} alt={artworkAlt || ''} className="size-full object-cover" /> : <span>尚未生成</span>}
          </div>
          {originalPhoto && <button type="button" onClick={generateWatercolor} disabled={generating || busy} className={cn(buttonOutline, 'h-10 px-4')}>{generating ? '生成中…' : artwork ? '重新生成水彩' : '由原图生成水彩'}</button>}
          <p className="text-xs leading-[1.7] text-ink-soft">可直接使用原图作为封面；水彩生成是可选功能。</p>
        </div>
      </div>

      {artwork && <Field id="field-artwork-alt" label="插畫替代文字" hint="描述图片内容，供螢幕閱讀器使用。"><TextInput id="field-artwork-alt" value={artworkAlt} onChange={(event) => onChange({ artworkAlt: event.target.value })} placeholder="例如：杯中的深色咖啡雞尾酒與三顆咖啡豆" /></Field>}
    </div>
  )
}
