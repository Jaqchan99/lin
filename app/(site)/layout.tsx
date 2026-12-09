import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getSiteProfile } from '@/lib/services/site-profile-service'

export default function SiteLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <SiteFrame>{children}</SiteFrame>
}

async function SiteFrame({ children }: { children: React.ReactNode }) {
  const profile = await getSiteProfile()
  return (
    <>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter profile={profile} />
    </>
  )
}
