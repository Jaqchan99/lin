'use client'

import Link from 'next/link'
import { CocktailDetail } from '@/components/cocktail-detail'
import { CocktailPager } from '@/components/cocktail-pager'
import { getAdjacent, type Cocktail } from '@/lib/cocktails'

export function CocktailDetailView({ cocktail, published }: { cocktail: Cocktail; published: Cocktail[] }) {
  const { prev, next } = getAdjacent(published, cocktail.slug)

  return (
    <>
      <CocktailDetail
        cocktail={cocktail}
        index={published.indexOf(cocktail)}
        total={published.length}
      />
      {published.length > 1 && <CocktailPager prev={prev} next={next} />}
    </>
  )
}
