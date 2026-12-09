'use client'
import { useState } from 'react'
import { updateSiteProfile, type SiteProfile } from '@/lib/services/site-profile-service'
export function ProfileEditor({ initial }: { initial: SiteProfile }) {
  const [value,setValue]=useState(initial); const [notice,setNotice]=useState('')
  const patch=(key:keyof SiteProfile,v:string)=>setValue(x=>({...x,[key]:v}))
  async function submit(e:React.FormEvent){e.preventDefault();setNotice('儲存中…');try{await updateSiteProfile(value);setNotice('主页资料已保存。')}catch(err){setNotice(err instanceof Error?err.message:'保存失败。')}}
  const fields:[keyof SiteProfile,string,string][]=[['display_name','名称','LIN'],['role','身份','Bartender / Mixologist'],['headline','主标题',''],['intro','首页介绍',''],['about','关于我',''],['experience','经历',''],['focus','专注',''],['email','Email',''],['instagram_url','Instagram URL',''],['wechat','微信','']]
  return <form onSubmit={submit} className="mx-auto flex w-full max-w-[900px] flex-col gap-5 px-5 py-10 sm:px-10"><h1 className="text-4xl font-medium">主页资料</h1>{fields.map(([key,label,placeholder])=><label key={key} className="flex flex-col gap-2 text-sm">{label}<textarea rows={key==='intro'||key==='about'||key==='headline'?3:1} value={value[key]} placeholder={placeholder} onChange={e=>patch(key,e.target.value)} className="border border-rule px-3 py-2" /></label>)}<button className="h-11 self-start bg-ink px-6 text-sm text-white">保存</button><p role="status" className="text-sm text-ink-soft">{notice}</p></form>
}
