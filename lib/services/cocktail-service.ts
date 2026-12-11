'use server'

import { revalidatePath } from 'next/cache'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { getPublishIssues, type Cocktail, type CocktailStatus } from '@/lib/cocktails'
import { watercolorImageEditPrompt } from '@/lib/prompts/watercolor-image-edit'

export type CocktailWriteInput = Omit<Cocktail, 'id' | 'updatedAt'> & { id?: string }

async function requireOwner() {
  const supabase = await createSupabaseServerClient()
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) throw new Error('請先登入 LIN Studio。')
  const { data: isOwner, error } = await supabase.rpc('is_owner')
  if (error || !isOwner) throw new Error('此帳號沒有 LIN Studio 的管理權限。')
  return supabase
}

function toCocktailRow(input: CocktailWriteInput) {
  return {
    slug: input.slug,
    name: input.name,
    intro: input.intro,
    category: input.category,
    method: input.method,
    flavor: input.flavor,
    taste: input.taste || null,
    inspiration: input.inspiration || null,
    story: input.story || null,
    featured: input.featured,
    title_variant: input.titleVariant,
    is_placeholder: input.isPlaceholder,
  }
}

async function replaceIngredients(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>, cocktailId: string, items: Cocktail['ingredients']) {
  const { error: deleteError } = await supabase.from('cocktail_ingredients').delete().eq('cocktail_id', cocktailId)
  if (deleteError) throw new Error(deleteError.message)
  if (!items.length) return
  const { error } = await supabase.from('cocktail_ingredients').insert(items.map((item, index) => ({
    cocktail_id: cocktailId,
    position: index + 1,
    measure: item.measure.trim() || null,
    name: item.name.trim(),
  })).filter((item) => item.name))
  if (error) throw new Error(error.message)
}

async function syncWatercolor(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>, cocktailId: string, input: CocktailWriteInput) {
  if (!input.artwork) return
  const marker = '/storage/v1/object/public/cocktail-images/'
  const path = input.artwork.includes(marker) ? input.artwork.split(marker)[1] : input.artwork
  if (path.startsWith('data:')) {
    throw new Error('水彩插畫需由生成服務上传到 Supabase Storage。')
  }
  const { error } = await supabase.from('cocktail_artworks').upsert({
    cocktail_id: cocktailId,
    kind: 'watercolor',
    storage_path: path,
    alt_text: input.artworkAlt || null,
    mime_type: 'image/png',
  }, { onConflict: 'cocktail_id,kind' })
  if (error) throw new Error(error.message)
}

async function syncOriginalPhoto(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>, cocktailId: string, value: string) {
  if (!value) {
    const { data: previous } = await supabase.from('cocktail_artworks').select('storage_path').eq('cocktail_id', cocktailId).eq('kind', 'original_photo').maybeSingle()
    const { error } = await supabase.from('cocktail_artworks').delete().eq('cocktail_id', cocktailId).eq('kind', 'original_photo')
    if (error) throw new Error(error.message)
    if (previous?.storage_path) await supabase.storage.from('cocktail-images').remove([previous.storage_path])
    return
  }
  const marker = '/storage/v1/object/public/cocktail-images/'
  const path = value.includes(marker) ? value.split(marker)[1] : value
  if (path.startsWith('data:')) throw new Error('原始照片尚未上傳到雲端，請重新選擇圖片。')
  const { data: previous } = await supabase.from('cocktail_artworks').select('storage_path').eq('cocktail_id', cocktailId).eq('kind', 'original_photo').maybeSingle()
  const { error } = await supabase.from('cocktail_artworks').upsert({
    cocktail_id: cocktailId,
    kind: 'original_photo',
    storage_path: path,
    alt_text: null,
    mime_type: 'image/jpeg',
  }, { onConflict: 'cocktail_id,kind' })
  if (error) throw new Error(error.message)
  if (previous?.storage_path && previous.storage_path !== path) {
    await supabase.storage.from('cocktail-images').remove([previous.storage_path])
  }
}

export async function listCocktailsForOwner(): Promise<Cocktail[]> {
  const supabase = await requireOwner()
  const { data, error } = await supabase.from('cocktails').select(`
    *, cocktail_ingredients (*), cocktail_artworks (*), cocktail_publications (*)
  `).order('created_at', { ascending: true })
  if (error) throw new Error(error.message)
  const rows = (data ?? []) as unknown as Array<Record<string, any>>
  return rows.map((row) => {
    const publication = row.cocktail_publications?.[0]
    const arts = row.cocktail_artworks ?? []
    const watercolor = arts.find((item: any) => item.kind === 'watercolor')
    const original = arts.find((item: any) => item.kind === 'original_photo')
    const publicUrl = (storagePath: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/cocktail-images/${storagePath}`
    return {
      id: row.id, slug: row.slug, name: row.name, status: publication?.status ?? 'draft',
      intro: row.intro, category: row.category,
      ingredients: (row.cocktail_ingredients ?? []).sort((a: any, b: any) => a.position - b.position).map((item: any) => ({ measure: item.measure ?? '', name: item.name })),
      method: row.method ?? [], flavor: row.flavor ?? [], taste: row.taste ?? '',
      inspiration: row.inspiration ?? '', story: row.story ?? '',
      originalPhoto: original ? publicUrl(original.storage_path) : '',
      artwork: watercolor ? publicUrl(watercolor.storage_path) : '',
      artworkAlt: watercolor?.alt_text ?? '', featured: row.featured,
      titleVariant: row.title_variant, isPlaceholder: row.is_placeholder, updatedAt: row.updated_at,
    } as Cocktail
  })
}

export async function saveCocktail(input: CocktailWriteInput) {
  const supabase = await requireOwner()
  if (input.status === 'published') {
    const issues = getPublishIssues({ ...input, id: input.id ?? '', updatedAt: new Date().toISOString() })
    if (issues.length) throw new Error(`發佈前請補齊：${issues.join('、')}。`)
  }
  const row = toCocktailRow(input)
  const oldSlug = input.id
    ? (await supabase.from('cocktails').select('slug').eq('id', input.id).maybeSingle()).data?.slug
    : undefined
  const query = supabase.from('cocktails').upsert({ ...row, ...(input.id ? { id: input.id } : {}) }, { onConflict: 'id' }).select('id').single()
  const { data, error } = await query
  if (error) throw new Error(error.message)
  await replaceIngredients(supabase, data.id, input.ingredients)
  await syncOriginalPhoto(supabase, data.id, input.originalPhoto)
  await syncWatercolor(supabase, data.id, input)
  const { error: publicationError } = await supabase.from('cocktail_publications').upsert({
    cocktail_id: data.id,
    status: input.status,
    published_at: input.status === 'published' ? new Date().toISOString() : null,
    unpublished_at: input.status === 'draft' ? new Date().toISOString() : null,
  }, { onConflict: 'cocktail_id' })
  if (publicationError) throw new Error(publicationError.message)
  revalidatePath('/')
  revalidatePath('/collection')
  revalidatePath(`/cocktail/${input.slug}`)
  if (oldSlug && oldSlug !== input.slug) revalidatePath(`/cocktail/${oldSlug}`)
  revalidatePath('/studio')
  return data.id as string
}

export async function setCocktailPublication(id: string, status: CocktailStatus) {
  const supabase = await requireOwner()
  if (status === 'published') {
    const { data: row, error: fetchError } = await supabase.from('cocktails').select('id,slug,name,intro').eq('id', id).single()
    if (fetchError) throw new Error(fetchError.message)
    const { data: ingredients } = await supabase.from('cocktail_ingredients').select('name').eq('cocktail_id', id)
    const { data: artwork } = await supabase.from('cocktail_artworks').select('id').eq('cocktail_id', id).in('kind', ['watercolor', 'original_photo']).limit(1).maybeSingle()
    if (!row.name.trim() || !row.slug || !row.intro.trim() || !ingredients?.some((item) => item.name.trim()) || !artwork) {
      throw new Error('發佈前請補齊名稱、網址、描述、至少一項材料與封面圖片（可以先用原圖）。')
    }
  }
  const { error } = await supabase.from('cocktail_publications').upsert({
    cocktail_id: id, status, published_at: status === 'published' ? new Date().toISOString() : null,
    unpublished_at: status === 'draft' ? new Date().toISOString() : null,
  }, { onConflict: 'cocktail_id' })
  if (error) throw new Error(error.message)
  revalidatePath('/')
  revalidatePath('/collection')
  revalidatePath('/studio')
}

export async function deleteCocktail(id: string) {
  const supabase = await requireOwner()
  const { data: artworks, error: listError } = await supabase.from('cocktail_artworks').select('storage_path').eq('cocktail_id', id)
  if (listError) throw new Error(listError.message)
  const { error } = await supabase.from('cocktails').delete().eq('id', id)
  if (error) throw new Error(error.message)
  if (artworks?.length) {
    const { error: storageError } = await supabase.storage.from('cocktail-images').remove(artworks.map((item) => item.storage_path))
    if (storageError) throw new Error(`作品已刪除，但 Storage 清理失敗：${storageError.message}`)
  }
  revalidatePath('/')
  revalidatePath('/collection')
  revalidatePath('/studio')
}

export async function uploadOriginalPhoto(cocktailId: string, fileName: string, mimeType: string, base64: string) {
  const supabase = await requireOwner()
  if (!mimeType.startsWith('image/')) throw new Error('請選擇圖片檔案。')
  const bytes = Buffer.from(base64, 'base64')
  if (bytes.byteLength > 15 * 1024 * 1024) throw new Error('圖片超過 15 MB，請先縮小後再上傳。')
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '-').slice(-80) || 'original.jpg'
  const storagePath = `${cocktailId}/original/${Date.now()}-${safeName}`
  const { error: uploadError } = await supabase.storage.from('cocktail-images').upload(storagePath, bytes, { contentType: mimeType, upsert: false })
  if (uploadError) throw new Error(uploadError.message)
  const { data: previous, error: previousError } = await supabase.from('cocktail_artworks').select('storage_path').eq('cocktail_id', cocktailId).eq('kind', 'original_photo').maybeSingle()
  if (previousError) {
    await supabase.storage.from('cocktail-images').remove([storagePath])
    throw new Error(previousError.message)
  }
  const { error: recordError } = await supabase.from('cocktail_artworks').upsert({
    cocktail_id: cocktailId, kind: 'original_photo', storage_path: storagePath,
    alt_text: null, mime_type: mimeType, byte_size: bytes.byteLength,
  }, { onConflict: 'cocktail_id,kind' })
  if (recordError) {
    await supabase.storage.from('cocktail-images').remove([storagePath])
    throw new Error(recordError.message)
  }
  if (previous?.storage_path) {
    await supabase.storage.from('cocktail-images').remove([previous.storage_path])
  }
  revalidatePath('/studio')
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/cocktail-images/${storagePath}`
}

export async function removeOriginalPhoto(cocktailId: string) {
  const supabase = await requireOwner()
  const { data: previous, error: lookupError } = await supabase.from('cocktail_artworks').select('storage_path').eq('cocktail_id', cocktailId).eq('kind', 'original_photo').maybeSingle()
  if (lookupError) throw new Error(lookupError.message)
  if (previous?.storage_path) {
    const { error: storageError } = await supabase.storage.from('cocktail-images').remove([previous.storage_path])
    if (storageError) throw new Error(storageError.message)
  }
  const { error } = await supabase.from('cocktail_artworks').delete().eq('cocktail_id', cocktailId).eq('kind', 'original_photo')
  if (error) throw new Error(error.message)
  revalidatePath('/studio')
}

export type WatercolorGenerationActionResult =
  | { success: true; url: string }
  | { success: false; error: string }

export async function generateWatercolorForCocktail(cocktailId: string): Promise<WatercolorGenerationActionResult> {
  try {
    const supabase = await requireOwner()
    const { data: cocktail, error: cocktailError } = await supabase.from('cocktails').select('name').eq('id', cocktailId).single()
    if (cocktailError) throw new Error(cocktailError.message)
    const { data: original, error: originalError } = await supabase.from('cocktail_artworks').select('storage_path,mime_type').eq('cocktail_id', cocktailId).eq('kind', 'original_photo').single()
    if (originalError || !original) throw new Error('請先上傳原始照片。')
    const { data: originalFile, error: downloadError } = await supabase.storage.from('cocktail-images').download(original.storage_path)
    if (downloadError || !originalFile) throw new Error(`讀取 Supabase 原圖失敗：${downloadError?.message || '找不到圖片檔案'}`)
    const originalBytes = Buffer.from(await originalFile.arrayBuffer())
    const inputImage = `data:${original.mime_type || originalFile.type || 'image/jpeg'};base64,${originalBytes.toString('base64')}`
    const endpoint = process.env.ALIYUN_IMAGE_API_URL || 'https://cn-beijing.maas.qianwenaiapi.com/api/v1/services/aigc/multimodal-generation/generation'
    const apiKey = process.env.ALIYUN_API_KEY
    const model = process.env.ALIYUN_IMAGE_MODEL
    if (!apiKey || !model) throw new Error('尚未設定水彩生成服務，請配置 ALIYUN_API_KEY 與 ALIYUN_IMAGE_MODEL。')

    let response: Response
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          model,
          input: {
            messages: [{
              role: 'user',
              content: [
                { image: inputImage },
                { text: `${watercolorImageEditPrompt}\nCocktail name for visual reference: ${cocktail.name}` },
              ],
            }],
          },
          parameters: {
            prompt_extend: true,
            size: '1024*1280',
            n: 1,
            response_format: 'b64_json',
            watermark: false,
          },
        }),
        signal: AbortSignal.timeout(600_000),
      })
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : String(cause)
      const code = cause instanceof Error && 'cause' in cause && cause.cause instanceof Error ? cause.cause.message : ''
      throw new Error(`連接阿里雲圖像接口失敗：${detail}${code ? ` (${code})` : ''}`)
    }
    if (!response.ok) {
      const details = await response.text()
      let message = details
      try {
        const errorPayload = JSON.parse(details) as { error?: { message?: string }; message?: string }
        message = errorPayload.error?.message || errorPayload.message || details
      } catch { /* Keep the provider's plain-text response. */ }
      const requestId = response.headers.get('x-request-id')
      console.error('[watercolor] Alibaba image API error', { status: response.status, requestId, message: message.slice(0, 500) })
      throw new Error(`阿里雲圖片服務返回 ${response.status}：${message.slice(0, 400) || response.statusText}`)
    }
    const payload = await response.json() as {
      output?: { choices?: Array<{ message?: { content?: Array<{ image?: string }> } }> }
      request_id?: string
      code?: string
      message?: string
    }
    if (payload.code) throw new Error(`阿里雲生成失敗（${payload.code}）：${payload.message || '未提供錯誤詳情'}`)
    const imageValue = payload.output?.choices?.[0]?.message?.content?.find((part) => part.image)?.image
    if (!imageValue) throw new Error(`阿里雲沒有返回圖片${payload.request_id ? `（request_id: ${payload.request_id}）` : ''}。`)
    let imageBytes: Buffer
    const mimeType = 'image/png'
    if (imageValue.startsWith('data:')) {
      const base64 = imageValue.slice(imageValue.indexOf(',') + 1)
      imageBytes = Buffer.from(base64, 'base64')
    } else {
      const generatedImage = await fetch(imageValue, { signal: AbortSignal.timeout(120_000) })
      if (!generatedImage.ok) throw new Error(`無法下載生成結果（${generatedImage.status}）。`)
      imageBytes = Buffer.from(await generatedImage.arrayBuffer())
    }

    const storagePath = `${cocktailId}/watercolor/${Date.now()}.png`
    const { error: uploadError } = await supabase.storage.from('cocktail-images').upload(storagePath, imageBytes, { contentType: mimeType, upsert: false })
    if (uploadError) throw new Error(uploadError.message)
    const { data: previous } = await supabase.from('cocktail_artworks').select('storage_path').eq('cocktail_id', cocktailId).eq('kind', 'watercolor').maybeSingle()
    const { error: recordError } = await supabase.from('cocktail_artworks').upsert({ cocktail_id: cocktailId, kind: 'watercolor', storage_path: storagePath, alt_text: `${cocktail.name} 的水彩插畫`, mime_type: mimeType, byte_size: imageBytes.byteLength }, { onConflict: 'cocktail_id,kind' })
    if (recordError) { await supabase.storage.from('cocktail-images').remove([storagePath]); throw new Error(recordError.message) }
    if (previous?.storage_path) await supabase.storage.from('cocktail-images').remove([previous.storage_path])
    revalidatePath('/studio')
    return { success: true, url: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/cocktail-images/${storagePath}` }
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : '水彩生成失敗，請稍後再試。'
    console.error('[watercolor] Generation failed:', message)
    return { success: false, error: message }
  }
}

export async function createBlankCocktailDraft() {
  const supabase = await requireOwner()
  const id = crypto.randomUUID()
  const slug = `draft-${id.slice(0, 8)}`
  const { error } = await supabase.from('cocktails').insert({ id, slug, name: '未命名作品', intro: '', category: 'gin', method: [], flavor: [{label:'甜度',value:3},{label:'苦度',value:3},{label:'酸度',value:3},{label:'酒感',value:3}], featured: false, title_variant: 'bold', is_placeholder: false })
  if (error) throw new Error(error.message)
  const { error: publicationError } = await supabase.from('cocktail_publications').insert({ cocktail_id:id, status:'draft' })
  if (publicationError) { await supabase.from('cocktails').delete().eq('id',id); throw new Error(publicationError.message) }
  return id
}
