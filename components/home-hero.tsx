import Image from 'next/image'
import Link from 'next/link'
import type { Cocktail } from '@/lib/cocktails'
import type { SiteProfile } from '@/lib/services/site-profile-service'

type HomeHeroProps = {
  cocktail?: Cocktail
  index: number
  profile: SiteProfile
}

export function HomeHero({ cocktail, index, profile }: HomeHeroProps) {
  return (
    <section
      aria-labelledby="hero-title"
      data-home-hero-stage
      className="mx-auto w-full max-w-[1440px] px-5 pt-10 pb-20 sm:px-10 sm:pt-16 sm:pb-28 lg:min-h-[150vh] lg:px-16 lg:pt-20 lg:pb-32"
    >
      <div className="grid gap-14 lg:min-h-[120vh] lg:grid-cols-12 lg:items-center lg:gap-10">
        <div className="flex flex-col gap-10 lg:col-span-7 lg:gap-14">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] tracking-[0.2em] uppercase">
            <span>{profile.role}</span>
            <span aria-hidden className="h-px w-8 bg-ink" />
            <span className="tracking-[0.2em] text-ink-soft">調酒師</span>
          </p>

          <h1
            id="hero-title"
            className="font-serif text-[clamp(4.5rem,12vw,10rem)] leading-[0.82] font-medium tracking-[0.02em]"
          >
            {profile.display_name}
          </h1>

          <div className="flex max-w-[34rem] flex-col gap-6">
            <p className="text-xl leading-relaxed font-light sm:text-2xl">
              {profile.intro}
            </p>
            <p className="text-sm leading-[1.9] text-ink-soft">
              {profile.about}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link
              href="/collection"
              className="motion-button group inline-flex h-12 items-center gap-3 bg-ink px-7 text-sm tracking-[0.12em] text-white transition-colors outline-offset-4 hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-ink"
            >
              瀏覽作品集
              <span
                aria-hidden
                className="transition-transform group-hover:translate-x-1"
              >
                →
              </span>
            </Link>
            <Link
              href="/#about"
              className="text-sm tracking-[0.12em] underline-offset-[6px] hover:underline"
            >
              關於我
            </Link>
          </div>
        </div>

        {cocktail && (
        <figure className="lg:sticky lg:top-[16vh] lg:col-span-5 lg:h-[68vh] lg:self-start">
          <Link
            href={`/cocktail/${cocktail.slug}`}
            className="group block h-full outline-offset-8 focus-visible:outline-2 focus-visible:outline-ink"
          >
            <div className="relative aspect-[4/5] w-full overflow-hidden bg-mist lg:mx-auto lg:h-[calc(100%-2rem)] lg:w-auto lg:max-w-full">
              <div className="absolute -inset-y-12 inset-x-0 will-change-transform" data-home-hero-parallax>
                <Image
                  src={cocktail.artwork}
                  alt={cocktail.artworkAlt}
                  fill
                  priority
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  className="object-cover"
                />
              </div>
            </div>
            <figcaption className="mt-4 flex items-baseline justify-between gap-4 text-[11px] tracking-[0.16em] uppercase">
              <span className="font-wide font-bold tracking-[0.04em]">
                {cocktail.name}
              </span>
              <span className="text-ink-soft tabular-nums">
                {`Nº ${String(index + 1).padStart(2, '0')}`}
              </span>
            </figcaption>
          </Link>
        </figure>
        )}
      </div>
    </section>
  )
}
