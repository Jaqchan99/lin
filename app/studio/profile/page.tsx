import { ProfileEditor } from '@/components/studio/profile-editor'
import { getSiteProfile } from '@/lib/services/site-profile-service'
export default async function ProfilePage(){ return <ProfileEditor initial={await getSiteProfile()} /> }
