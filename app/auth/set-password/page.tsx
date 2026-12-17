import { redirect } from 'next/navigation'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { SetPasswordForm } from './set-password-form'

export default async function SetPasswordPage() {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login?error=invitation-required')

  // Supabase invite links sign in with the invited user metadata marker. A normal
  // password login must not be mistaken for an invitation activation session.
  if (user.invited_at == null) redirect('/login?error=invitation-required')

  return <SetPasswordForm />
}
