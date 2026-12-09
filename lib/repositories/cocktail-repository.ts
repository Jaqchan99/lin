import type {
  Cocktail,
  CocktailArtwork,
  CocktailPublication,
  CocktailRecord,
  FlavorAxis,
  Ingredient,
} from '@/lib/cocktails'
import { createFlavor } from '@/lib/cocktails'
import { createSupabaseServerClient } from '@/lib/supabase/server'

type DbIngredient = {
  id: string
  cocktail_id: string
  position: number
  measure: string | null
  name: string
  created_at: string
  updated_at: string
}

type DbArtwork = {
  id: string
  cocktail_id: string
  kind: CocktailArtwork['kind']
  storage_path: string
  alt_text: string | null
  mime_type: string
  byte_size: number | null
  width: number | null
  height: number | null
  created_at: string
  updated_at: string
}

type DbPublication = {
  id: string
  cocktail_id: string
  status: CocktailPublication['status']
  published_at: string | null
  unpublished_at: string | null
  created_at: string
  updated_at: string
}

type DbCocktail = {
  id: string
  slug: string
  name: string
  intro: string
  category: Cocktail['category']
  method: string[] | null
  flavor: unknown
  taste: string | null
  inspiration: string | null
  story: string | null
  featured: boolean
  title_variant: Cocktail['titleVariant']
  is_placeholder: boolean
  created_at: string
  updated_at: string
  cocktail_ingredients: DbIngredient[]
  cocktail_artworks: DbArtwork[]
  cocktail_publications: DbPublication[]
}

function parseFlavor(value: unknown): FlavorAxis[] {
  if (!Array.isArray(value)) return createFlavor([3, 3, 3, 3])
  const values = value.map((axis) => {
    if (!axis || typeof axis !== 'object') return 3
    const candidate = (axis as { value?: unknown }).value
    return typeof candidate === 'number' ? candidate : 3
  })
  return createFlavor(values)
}

function mapArtwork(artwork: DbArtwork): CocktailArtwork {
  return {
    id: artwork.id,
    cocktailId: artwork.cocktail_id,
    kind: artwork.kind,
    storagePath: artwork.storage_path,
    altText: artwork.alt_text,
    mimeType: artwork.mime_type,
    byteSize: artwork.byte_size,
    width: artwork.width,
    height: artwork.height,
    createdAt: artwork.created_at,
    updatedAt: artwork.updated_at,
  }
}

function mapPublication(publication: DbPublication): CocktailPublication {
  return {
    id: publication.id,
    cocktailId: publication.cocktail_id,
    status: publication.status,
    publishedAt: publication.published_at,
    unpublishedAt: publication.unpublished_at,
    createdAt: publication.created_at,
    updatedAt: publication.updated_at,
  }
}

function mapRecord(row: DbCocktail): CocktailRecord {
  const publication = row.cocktail_publications[0]
  const artworks = row.cocktail_artworks.map(mapArtwork)
  const watercolor = artworks.find((item) => item.kind === 'watercolor')
  const original = artworks.find((item) => item.kind === 'original_photo')
  const ingredients: Ingredient[] = [...row.cocktail_ingredients]
    .sort((a, b) => a.position - b.position)
    .map((item) => ({ measure: item.measure ?? '', name: item.name }))

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    status: publication?.status ?? 'draft',
    intro: row.intro,
    category: row.category,
    ingredients,
    method: row.method ?? [],
    flavor: parseFlavor(row.flavor),
    taste: row.taste ?? '',
    inspiration: row.inspiration ?? '',
    story: row.story ?? '',
    originalPhoto: original ? getArtworkUrl(original.storagePath) : '',
    artwork: watercolor ? getArtworkUrl(watercolor.storagePath) : '',
    artworkAlt: watercolor?.altText ?? '',
    featured: row.featured,
    titleVariant: row.title_variant,
    isPlaceholder: row.is_placeholder,
    updatedAt: row.updated_at,
    artworks,
    publication: publication ? mapPublication(publication) : {
      id: '',
      cocktailId: row.id,
      status: 'draft',
      publishedAt: null,
      unpublishedAt: null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    },
  }
}

const relationSelect = `
  *,
  cocktail_ingredients (*),
  cocktail_artworks (*),
  cocktail_publications!inner (*)
`

export async function listPublishedCocktails(): Promise<Cocktail[]> {
  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from('cocktails')
    .select(relationSelect)
    .eq('cocktail_publications.status', 'published')
    .order('created_at', { ascending: true })

  if (error) throw new Error(`Failed to load published cocktails: ${error.message}`)
  return ((data ?? []) as unknown as DbCocktail[]).map((row) => {
    const cocktail = mapRecord(row)
    return cocktail.artwork ? cocktail : { ...cocktail, artwork: cocktail.originalPhoto, artworkAlt: cocktail.name }
  })
}

export async function getPublishedCocktailBySlug(slug: string): Promise<Cocktail | null> {
  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from('cocktails')
    .select(relationSelect)
    .eq('slug', slug)
    .eq('cocktail_publications.status', 'published')
    .maybeSingle()

  if (error) throw new Error(`Failed to load cocktail: ${error.message}`)
  if (!data) return null
  const cocktail = mapRecord(data as unknown as DbCocktail)
  return cocktail.artwork ? cocktail : { ...cocktail, artwork: cocktail.originalPhoto, artworkAlt: cocktail.name }
}

export async function getPublishedCocktailSlugs(): Promise<{ slug: string }[]> {
  const cocktails = await listPublishedCocktails()
  return cocktails.map(({ slug }) => ({ slug }))
}

export function getArtworkUrl(path: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!url || !path) return path
  return `${url}/storage/v1/object/public/cocktail-images/${path}`
}
