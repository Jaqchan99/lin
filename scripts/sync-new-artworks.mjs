import fs from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !secret) throw new Error('请设置 NEXT_PUBLIC_SUPABASE_URL 和 SUPABASE_SECRET_KEY。')

const supabase = createClient(url, secret, { auth: { persistSession: false } })
const root = process.cwd()
const records = [
  { slug: 'blind-box', name: 'Blind Box', category: 'other', file: 'blind-box.jfif' },
  { slug: 'concordia', name: 'Concordia', category: 'gin', file: 'concordia.jfif' },
  { slug: 'brewed-and-bestowed', name: 'Brewed & Bestowed', category: 'other', file: 'brewed-and-bestowed.jfif' },
]

for (const item of records) {
  const { data: existing, error: lookupError } = await supabase.from('cocktails').select('id').eq('slug', item.slug).maybeSingle()
  if (lookupError) throw lookupError

  let cocktailId = existing?.id
  if (!cocktailId) {
    const { data, error } = await supabase.from('cocktails').insert({
      slug: item.slug,
      name: item.name,
      intro: '',
      category: item.category,
      method: [],
      flavor: [{ label: '甜度', value: 3 }, { label: '苦度', value: 3 }, { label: '酸度', value: 3 }, { label: '酒感', value: 3 }],
      taste: null,
      inspiration: null,
      story: null,
      featured: true,
      title_variant: 'bold',
      is_placeholder: false,
    }).select('id').single()
    if (error) throw error
    cocktailId = data.id
  } else {
    const { error } = await supabase.from('cocktails').update({ featured: true, title_variant: 'bold' }).eq('id', cocktailId)
    if (error) throw error
  }

  const filePath = path.join(root, 'public', 'art', item.file)
  const file = await fs.readFile(filePath)
  const storagePath = `${cocktailId}/watercolor/${item.file}`
  const { error: uploadError } = await supabase.storage.from('cocktail-images').upload(storagePath, file, { contentType: 'image/jpeg', upsert: true })
  if (uploadError) throw uploadError

  const { error: artworkError } = await supabase.from('cocktail_artworks').upsert({
    cocktail_id: cocktailId,
    kind: 'watercolor',
    storage_path: storagePath,
    alt_text: `${item.name} 水彩雞尾酒插畫。`,
    mime_type: 'image/jpeg',
    byte_size: file.byteLength,
  }, { onConflict: 'cocktail_id,kind' })
  if (artworkError) throw artworkError

  const { error: publicationError } = await supabase.from('cocktail_publications').upsert({
    cocktail_id: cocktailId,
    status: 'published',
    published_at: new Date().toISOString(),
    unpublished_at: null,
  }, { onConflict: 'cocktail_id' })
  if (publicationError) throw publicationError
  console.log(`Synced ${item.name}`)
}

const { error: featuredError } = await supabase.from('cocktails').update({ featured: false }).not('slug', 'in', '(blind-box,concordia,brewed-and-bestowed)')
if (featuredError) throw featuredError
const { error: negroniError } = await supabase.from('cocktails').update({ title_variant: 'bold' }).eq('slug', 'negroni')
if (negroniError) throw negroniError
console.log('Updated homepage featured set and Negroni title style.')
