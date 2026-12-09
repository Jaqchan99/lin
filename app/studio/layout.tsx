import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { StudioHeader } from '@/components/studio/studio-header'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: { default: 'Studio', template: '%s — LIN Studio' },
  description: 'LIN 的私人工作室：新增、編輯與發佈雞尾酒作品。',
  robots: { index: false, follow: false },
}

export default function StudioLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <ProtectedStudio>{children}</ProtectedStudio>
}

async function ProtectedStudio({ children }: { children: React.ReactNode }) {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: isOwner, error } = await supabase.rpc('is_owner')
  if (error || !isOwner) redirect('/login?reason=owner-only')

  return (
    <>
      <StudioHeader />
      <main className="flex-1">{children}</main>
    </>
  )
}
