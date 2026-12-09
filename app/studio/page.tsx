import { StudioList } from '@/components/studio/studio-list'
import { listCocktailsForOwner } from '@/lib/services/cocktail-service'

export default async function StudioPage() {
  const cocktails = await listCocktailsForOwner()
  return <StudioList cocktails={cocktails} />
}
