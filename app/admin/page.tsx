import {env} from 'cloudflare:workers'
import {owner} from '@/db/auth'
import {getState} from '@/db/core'
import Admin from './Admin'
export const dynamic='force-dynamic'
export const metadata={title:'Kelola AURA PLASTIK',robots:{index:false,follow:false}}
export default async function Dashboard(){
 const admin=await owner()
 if(!admin)return <main className="wrap section"><h2>Halaman khusus pengelola</h2><p>Masuk melalui Cloudflare Access dengan email pemilik yang terdaftar.</p><a className="textLink" href="/">Kembali ke toko</a></main>
 let state:Awaited<ReturnType<typeof getState>>
 try{state=await getState()}catch{return <main className="wrap section"><h2>Database sementara tidak tersedia</h2><p>Kuota D1 mungkin habis. Tidak ada perubahan yang diproses. Coba lagi setelah reset harian atau hubungi pengelola.</p><a className="textLink" href="/">Kembali ke toko</a></main>}
 return <Admin initial={state.all} settings={state.cfg} uploadsEnabled={Boolean(env.BUCKET)}/>
}
