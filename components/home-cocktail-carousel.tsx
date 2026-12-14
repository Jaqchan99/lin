'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { CocktailCard } from '@/components/cocktail-card'
import { SectionHeading } from '@/components/section-heading'
import type { Cocktail } from '@/lib/cocktails'

export function HomeCocktailCarousel({ cocktails }: { cocktails: Cocktail[] }) {
  const track = useRef<HTMLUListElement>(null)
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(false)

  useEffect(() => {
    const list = track.current
    const cards = list?.querySelectorAll<HTMLElement>('[data-carousel-card]')
    const initial = cards?.[Math.floor(cocktails.length / 2)]
    if (!list || !initial) return
    list.scrollLeft = initial.offsetLeft - (list.clientWidth - initial.offsetWidth) / 2
    updateEdges()
  }, [cocktails.length])

  if (!cocktails.length) return null

  function move(direction: -1 | 1) {
    const list = track.current
    if (!list) return
    const card = list.querySelector<HTMLElement>('[data-carousel-card]')
    const distance = card ? card.getBoundingClientRect().width + 32 : list.clientWidth * 0.8
    list.scrollBy({ left: direction * distance, behavior: 'smooth' })
  }

  function updateEdges() {
    const list = track.current
    if (!list) return
    setAtStart(list.scrollLeft <= 1)
    setAtEnd(list.scrollLeft + list.clientWidth >= list.scrollWidth - 1)
  }

  return (
    <section aria-labelledby="home-collection-title" className="mx-auto w-full max-w-[1440px] overflow-hidden pb-24 sm:pb-32">
      <div className="px-5 sm:px-10 lg:px-16">
        <SectionHeading id="home-collection-title" title="作品集" eyebrow="Collection" action={{ label: '查看全部', href: '/collection' }} />
      </div>

      <div className="mt-10 flex items-center justify-end gap-2 px-5 sm:px-10 lg:px-16">
        <p className="mr-auto text-[11px] tracking-[0.14em] text-ink-soft">左右滑動，慢慢逛</p>
        <button type="button" aria-label="向左瀏覽作品" onClick={() => move(-1)} disabled={atStart} className="motion-button inline-flex size-10 items-center justify-center border border-rule text-lg transition-colors hover:border-ink disabled:pointer-events-none disabled:opacity-30">
          <span aria-hidden>←</span>
        </button>
        <button type="button" aria-label="向右瀏覽作品" onClick={() => move(1)} disabled={atEnd} className="motion-button inline-flex size-10 items-center justify-center border border-rule text-lg transition-colors hover:border-ink disabled:pointer-events-none disabled:opacity-30">
          <span aria-hidden>→</span>
        </button>
      </div>

      <ul ref={track} onScroll={updateEdges} aria-label="全部已發佈雞尾酒作品" className="home-cocktail-track mt-7 flex snap-x snap-mandatory gap-8 overflow-x-auto overscroll-x-contain scroll-smooth pb-5 [scrollbar-width:thin]">
        {cocktails.map((cocktail, index) => (
          <li key={cocktail.id} data-carousel-card className="home-cocktail-slide shrink-0 snap-center">
            <CocktailCard cocktail={cocktail} index={index} href={`/cocktail/${cocktail.slug}`} priority={index < 2} />
          </li>
        ))}
      </ul>

      <div className="mt-7 px-5 text-center sm:px-10 lg:px-16">
        <Link href="/collection" className="motion-button inline-flex border-b border-ink pb-1 text-sm tracking-[0.12em]">探索全部作品</Link>
      </div>
    </section>
  )
}
