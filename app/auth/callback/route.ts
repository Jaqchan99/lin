import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')
  const origin = request.nextUrl.origin
  if (!code) return NextResponse.redirect(new URL('/login?error=invalid-invitation', origin))

  const supabase = await createSupabaseServerClient()
  const { error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) return NextResponse.redirect(new URL('/login?error=invitation-failed', origin))

  const response = NextResponse.redirect(new URL('/auth/set-password', origin))
  // Session cookies are written through the SSR cookie adapter. Redirect preserves them.
  return response
}
