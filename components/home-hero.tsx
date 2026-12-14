import Image from 'next/image'
import Link from 'next/link'
import type { Cocktail } from '@/lib/cocktails'
import type { SiteProfile } from '@/lib/services/site-profile-service'

type HomeHeroProps = {
  cocktail?: Cocktail
  profile: SiteProfile
}

export function HomeHero({ cocktail, profile }: HomeHeroProps) {
  const facts = [
    { label: '身份', value: profile.role },
    { label: '專注', value: profile.focus },
    { label: '經歷', value: profile.experience },
    { label: '聯絡', value: profile.email },
  ].filter((fact) => fact.value)

  return (
    <section aria-labelledby="hero-title" className="mx-auto w-full max-w-[1440px] px-5 pt-10 pb-20 sm:px-10 sm:pt-16 sm:pb-28 lg:px-16 lg:pt-[14vh] lg:pb-0">
      <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-10">
        <div className="flex flex-col lg:col-span-7">
          <article className="flex min-h-[60svh] flex-col justify-center gap-10 border-b border-rule py-12 lg:min-h-[62svh] lg:gap-14 lg:py-8">
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] tracking-[0.2em] uppercase">
              <span>{profile.role}</span>
              <span aria-hidden className="h-px w-8 bg-ink" />
              <span className="tracking-[0.2em] text-ink-soft">調酒師</span>
            </p>
            <h1 id="hero-title" className="font-serif text-[clamp(3.5rem,8vw,7.5rem)] leading-[0.9] font-medium tracking-[0.02em]">
              {profile.display_name}
            </h1>
            <p className="max-w-[34rem] text-xl leading-relaxed font-light sm:text-2xl">{profile.intro}</p>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
              <Link href="/collection" className="motion-button group inline-flex h-12 items-center gap-3 bg-ink px-7 text-sm tracking-[0.12em] text-white transition-colors outline-offset-4 hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-ink">
                瀏覽作品集
                <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
              </Link>
              <Link href="/#about" className="text-sm tracking-[0.12em] underline-offset-[6px] hover:underline">關於我</Link>
            </div>
          </article>

          <article className="flex min-h-[58svh] flex-col justify-center gap-7 border-b border-rule py-14 lg:min-h-[60svh] lg:py-12">
            <p className="text-[11px] tracking-[0.2em] text-ink-soft uppercase">About LIN</p>
            <h2 className="max-w-[38rem] font-serif text-4xl leading-[1.12] font-medium tracking-[0.01em] sm:text-5xl">{profile.headline}</h2>
            <p className="max-w-[34rem] text-sm leading-[1.9] text-ink-soft sm:text-base">{profile.about}</p>
          </article>
        </div>

        {cocktail && (
          <figure className="order-first lg:sticky lg:top-[14vh] lg:order-none lg:col-span-5 lg:row-span-1 lg:h-[72vh] lg:self-start">
            <div className="relative mx-auto h-[48svh] min-h-[320px] max-h-[620px] w-full max-w-[560px] sm:h-[58svh] lg:h-full lg:max-h-none">
              <Image src={cocktail.artwork} alt={cocktail.artworkAlt} fill priority sizes="(min-width: 1024px) 40vw, 100vw" className="object-contain" />
            </div>
          </figure>
        )}
      </div>

      <article className="flex min-h-[58svh] flex-col justify-center py-14 lg:min-h-[60svh] lg:w-7/12 lg:py-12">
        <p className="mb-8 text-[11px] tracking-[0.2em] text-ink-soft uppercase">Practice &amp; Contact</p>
        <dl className="max-w-[38rem]">
          {facts.map((fact) => (
            <div key={fact.label} className="grid grid-cols-[6rem_1fr] gap-4 border-t border-rule py-5 text-sm first:border-t-0 first:pt-0 sm:grid-cols-[7rem_1fr]">
              <dt className="text-ink-soft">{fact.label}</dt>
              <dd className="leading-[1.8]">{fact.value}</dd>
            </div>
          ))}
          {profile.instagram_url && (
            <div className="grid grid-cols-[6rem_1fr] gap-4 border-t border-rule py-5 text-sm sm:grid-cols-[7rem_1fr]">
              <dt className="text-ink-soft">Instagram</dt>
              <dd><a className="underline underline-offset-4" href={profile.instagram_url} target="_blank" rel="noreferrer">{profile.instagram_url}</a></dd>
            </div>
          )}
        </dl>
      </article>
    </section>
  )
}
