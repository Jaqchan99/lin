'use server'
import { revalidatePath } from 'next/cache'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export type SiteProfile = { display_name:string; role:string; headline:string; intro:string; about:string; experience:string; focus:string; email:string; instagram_url:string; wechat:string }
const profilePlaceholders = {
  display_name: 'Yanling Lin',
  role: '請在這裡填寫你的身份，例如：Bartender / Mixologist',
  headline: '請在這裡寫一句代表你的首頁主標題。',
  intro: '在這裡介紹你自己吧～可以聊聊你的背景、風格，還有你為什麼開始記錄這些雞尾酒。',
  about: '在這裡寫寫 About Me 吧～分享你的經歷、喜歡的味道，或任何想讓大家認識你的事情。',
  experience: '請在這裡填寫你的經歷。',
  focus: '請在這裡填寫你的專注方向。',
  email: '', instagram_url: '', wechat: '',
}
export async function getSiteProfile(): Promise<SiteProfile> {
  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase.from('site_profile').select('*').eq('id', true).maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return profilePlaceholders
  const oldIntro = '我是 LIN，一位調酒師。把每一杯酒的顏色、杯型與裝飾，畫成一張水彩，再寫下它的配方。'
  const oldAbout = '這裡是我的個人作品集，也是一份持續增添的雞尾酒檔案。'
  const oldHeadline = '一杯好酒，是味道、溫度與顏色的總和。'
  return {
    ...data,
    display_name: data.display_name === 'LIN' ? profilePlaceholders.display_name : data.display_name,
    headline: data.headline === oldHeadline ? profilePlaceholders.headline : data.headline,
    intro: data.intro === oldIntro ? profilePlaceholders.intro : data.intro,
    about: data.about === oldAbout ? profilePlaceholders.about : data.about,
    role: data.role === 'Bartender / Mixologist' ? profilePlaceholders.role : data.role,
    focus: data.focus === '經典雞尾酒、水彩手繪酒款檔案' ? profilePlaceholders.focus : data.focus,
  }
}
export async function updateSiteProfile(input: SiteProfile) {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser(); if (!user) throw new Error('請先登入。')
  const { data: owner } = await supabase.rpc('is_owner'); if (!owner) throw new Error('沒有管理權限。')
  const { error } = await supabase.from('site_profile').upsert({ id:true, ...input }, { onConflict:'id' }); if (error) throw new Error(error.message)
  revalidatePath('/'); revalidatePath('/studio');
}
