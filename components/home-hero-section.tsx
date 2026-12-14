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
    const stage = artwork?.closest<HTMLElement>('[data-home-hero-stage]')
    const desktop = window.matchMedia('(min-width: 1024px)')
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!artwork || !stage) return
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (reducedMotion.matches) {
          artwork.style.transform = ''
          return
        }
        const scrollRange = Math.max(1, stage.offsetHeight - window.innerHeight)
        const stageTop = window.scrollY + stage.getBoundingClientRect().top
        const progress = Math.max(0, Math.min(1, (window.scrollY - stageTop) / scrollRange))
        const offset = (0.5 - progress) * 76
        artwork.style.transform = `translate3d(0, ${offset}px, 0)`
      })
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    desktop.addEventListener('change', update)
    reducedMotion.addEventListener('change', update)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      desktop.removeEventListener('change', update)
      reducedMotion.removeEventListener('change', update)
      artwork.style.transform = ''
    }
  }, [])
  return <HomeHero cocktail={hero} index={hero ? published.indexOf(hero) : 0} profile={profile} />
}
