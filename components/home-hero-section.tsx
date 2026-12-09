'use client'

import { HomeHero } from '@/components/home-hero'
import type { Cocktail } from '@/lib/cocktails'
import type { SiteProfile } from '@/lib/services/site-profile-service'

/** Picks the showcase piece: the espresso martini if public, else the first featured entry. */
export function HomeHeroSection({ cocktails, profile }: { cocktails: Cocktail[]; profile: SiteProfile }) {
  const published = cocktails
  const hero =
    published.find((cocktail) => cocktail.slug === 'espresso-martini') ??
    published.find((cocktail) => cocktail.featured) ??
    published[0]

  return <HomeHero cocktail={hero} index={hero ? published.indexOf(hero) : 0} profile={profile} />
}
