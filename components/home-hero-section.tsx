import { HomeHero } from '@/components/home-hero'
import type { Cocktail } from '@/lib/cocktails'
import type { SiteProfile } from '@/lib/services/site-profile-service'

/** Picks the showcase piece: the espresso martini if public, else first featured. */
export function HomeHeroSection({ cocktails, profile }: { cocktails: Cocktail[]; profile: SiteProfile }) {
  const hero =
    cocktails.find((cocktail) => cocktail.slug === 'espresso-martini') ??
    cocktails.find((cocktail) => cocktail.featured) ??
    cocktails[0]

  return <HomeHero cocktail={hero} profile={profile} />
}
