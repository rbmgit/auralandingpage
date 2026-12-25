import {requireChatGPTUser} from '../chatgpt-auth'
import {owner} from '@/db/auth'
import {getState} from '@/db/core'
import Admin from './Admin'
export const dynamic='force-dynamic'
export const metadata={title:'Kelola AURA PLASTIK',robots:{index:false,follow:false}}
export default async function Dashboard(){
 await requireChatGPTUser('/admin')
 const admin=await owner(true)
 if(!admin)return <main className="wrap section"><h2>Halaman khusus pengelola</h2><a className="textLink" href="/">Kembali ke toko</a></main>
 const {all,cfg}=await getState()
 return <Admin initial={all} settings={cfg}/>
}
