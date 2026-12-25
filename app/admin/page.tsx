import {env} from 'cloudflare:workers'
import {owner} from '@/db/auth'
import {getState} from '@/db/core'
import Admin from './Admin'
export const dynamic='force-dynamic'
export const metadata={title:'Kelola AURA PLASTIK',robots:{index:false,follow:false}}
export default async function Dashboard(){
 const admin=await owner()
 if(!admin)return <main className="wrap section"><h2>Halaman khusus pengelola</h2><p>Masuk melalui Cloudflare Access dengan email pemilik yang terdaftar.</p><a className="textLink" href="/">Kembali ke toko</a></main>
 const {all,cfg}=await getState()
 return <Admin initial={all} settings={cfg} uploadsEnabled={Boolean(env.BUCKET)}/>
}
