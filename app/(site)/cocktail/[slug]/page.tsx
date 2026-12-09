import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CocktailDetailView } from '@/components/cocktail-detail-view'
import { listPublishedCocktails } from '@/lib/repositories/cocktail-repository'
import { findBySlug } from '@/lib/cocktails'

type PageProps = {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params
  const cocktails = await listPublishedCocktails()
  const cocktail = findBySlug(cocktails, slug)
  if (!cocktail) return { title: '雞尾酒' }

  return {
    title: cocktail.name,
    description: cocktail.intro,
    openGraph: { images: [cocktail.artwork] },
  }
}

export default async function CocktailPage({ params }: PageProps) {
  const { slug } = await params
  const cocktails = await listPublishedCocktails()
  const cocktail = findBySlug(cocktails, slug)
  if (!cocktail) return notFound()
  return <CocktailDetailView cocktail={cocktail} published={cocktails} />
}
