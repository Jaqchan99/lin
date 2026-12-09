import fs from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !secret) {
  throw new Error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY before running the seed.')
}

const supabase = createClient(url, secret, { auth: { persistSession: false } })
const root = process.cwd()
const artworks = {
  negroni: 'negroni.png',
  margarita: 'margarita.png',
  'espresso-martini': 'espresso-martini.png',
  'aperol-spritz': 'aperol-spritz.png',
  'dry-martini': 'dry-martini.png',
  'old-fashioned': 'old-fashioned.png',
  'blind-box': 'blind-box.jfif',
  concordia: 'concordia.jfif',
  'brewed-and-bestowed': 'brewed-and-bestowed.jfif',
}

const seedModule = await import(path.join(root, 'lib/mock-data.ts'))
const cocktails = seedModule.seedCocktails

for (const item of cocktails) {
  const { data: cocktail, error: cocktailError } = await supabase
    .from('cocktails')
    .upsert({
      slug: item.slug,
      name: item.name,
      intro: item.intro,
      category: item.category,
      method: item.method,
      flavor: item.flavor,
      taste: item.taste || null,
      inspiration: item.inspiration || null,
      story: item.story || null,
      featured: ['blind-box', 'concordia', 'brewed-and-bestowed'].includes(item.slug),
      title_variant: item.titleVariant,
      is_placeholder: item.isPlaceholder,
      updated_at: item.updatedAt,
    }, { onConflict: 'slug' })
    .select('id')
    .single()

  if (cocktailError) throw cocktailError

  const ingredients = item.ingredients.map((ingredient, index) => ({
    cocktail_id: cocktail.id,
    position: index + 1,
    measure: ingredient.measure || null,
    name: ingredient.name,
  }))
  await supabase.from('cocktail_ingredients').delete().eq('cocktail_id', cocktail.id)
  if (ingredients.length) {
    const { error } = await supabase.from('cocktail_ingredients').insert(ingredients)
    if (error) throw error
  }

  const imageName = artworks[item.slug]
  if (imageName) {
    const filePath = path.join(root, 'public', 'art', imageName)
    const file = await fs.readFile(filePath)
    const storagePath = `${cocktail.id}/watercolor/${imageName}`
    const { error: uploadError } = await supabase.storage
      .from('cocktail-images')
      .upload(storagePath, file, { contentType: imageName.endsWith('.jfif') ? 'image/jpeg' : 'image/png', upsert: true })
    if (uploadError) throw uploadError

    const { error: artworkError } = await supabase.from('cocktail_artworks').upsert({
      cocktail_id: cocktail.id,
      kind: 'watercolor',
      storage_path: storagePath,
      alt_text: item.artworkAlt,
      mime_type: imageName.endsWith('.jfif') ? 'image/jpeg' : 'image/png',
      byte_size: file.byteLength,
    }, { onConflict: 'cocktail_id,kind' })
    if (artworkError) throw artworkError
  }

  const { error: publicationError } = await supabase.from('cocktail_publications').upsert({
    cocktail_id: cocktail.id,
    status: item.status,
    published_at: item.status === 'published' ? item.updatedAt : null,
    unpublished_at: null,
  }, { onConflict: 'cocktail_id' })
  if (publicationError) throw publicationError

  console.log(`Seeded ${item.slug}`)
}
