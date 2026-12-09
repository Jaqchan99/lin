import type { Metadata } from 'next'
import { NewCocktailStart } from '@/components/studio/new-cocktail-start'

export const metadata: Metadata = { title: '新增雞尾酒' }

export default function NewCocktailPage() {
  return <NewCocktailStart />
}
