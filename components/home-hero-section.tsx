'use client'

import { useEffect } from 'react'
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

  useEffect(() => {
    const artwork = document.querySelector<HTMLElement>('[data-home-hero-parallax]')
    if (!artwork || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const section = artwork.closest('[data-home-hero-stage]')
        if (!section) return
        const rect = section.getBoundingClientRect()
        const progress = (window.innerHeight - rect.top) / (window.innerHeight + rect.height)
        const offset = (progress - 0.5) * -76
        artwork.style.transform = `translate3d(0, ${offset}px, 0)`
      })
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      artwork.style.transform = ''
    }
  }, [])
  return <HomeHero cocktail={hero} index={hero ? published.indexOf(hero) : 0} profile={profile} />
}
