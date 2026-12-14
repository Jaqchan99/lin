import { AboutSection } from '@/components/about-section'
import { HomeCocktailCarousel } from '@/components/home-cocktail-carousel'
import { HomeHeroSection } from '@/components/home-hero-section'
import { listPublishedCocktails } from '@/lib/repositories/cocktail-repository'
import { getSiteProfile } from '@/lib/services/site-profile-service'

export default async function HomePage() {
  const cocktails = await listPublishedCocktails()
  const profile = await getSiteProfile()
  return (
    <>
      <HomeHeroSection cocktails={cocktails} profile={profile} />
      <HomeCocktailCarousel cocktails={cocktails} />
      <AboutSection profile={profile} />
    </>
  )
}
