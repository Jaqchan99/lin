import { SectionHeading } from '@/components/section-heading'
import type { SiteProfile } from '@/lib/services/site-profile-service'

export function AboutSection({ profile }: { profile: SiteProfile }) {
  return (
    <section
      id="about"
      aria-labelledby="about-title"
      className="mx-auto w-full max-w-[1440px] scroll-mt-20 px-5 pb-24 sm:px-10 sm:pb-32 lg:px-16"
    >
      <SectionHeading id="about-title" title="關於我" eyebrow="About" />

      <div className="mt-12 grid gap-12 sm:mt-16 lg:grid-cols-12 lg:gap-10">
        <div className="flex flex-col gap-8 lg:col-span-7">
          <p className="text-2xl leading-[1.6] font-light sm:text-3xl sm:leading-[1.55]">
            {profile.headline}
          </p>
          <p className="max-w-[34rem] text-sm leading-[1.9] text-ink-soft">
            {profile.about}
          </p>
        </div>

        <dl className="lg:col-span-4 lg:col-start-9">
          {[
            { label: '身份', value: profile.role },
            { label: '專注', value: profile.focus },
            { label: '經歷', value: profile.experience },
            { label: '合作與聯絡', value: profile.email },
          ].filter((fact) => fact.value).map((fact) => (
            <div
              key={fact.label}
              className="grid grid-cols-[6rem_1fr] gap-4 border-t border-rule py-4 text-sm first:border-t-0 first:pt-0 sm:grid-cols-[7rem_1fr]"
            >
              <dt className="text-ink-soft">{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
