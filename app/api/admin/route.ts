import {publishCatalog} from '@/db/catalog-publish'
import {env} from 'cloudflare:workers'
import {z} from 'zod'
import {getState,log,put,db,makeRow,operations,searchText} from '@/db/core'
import {owner} from '@/db/auth'
import {normalize} from '@/db/classify'
import {importFiles} from '@/db/import'
import {Invalid} from '@/db/excel'
const json=(o:any,status=200)=>Response.json(o,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
const no=()=>json({error:'Akses terbatas untuk pemilik toko.'},403)
const short=z.string().trim().min(1).max(200),opt=z.string().trim().max(300)
const image=z.string().regex(/^\/(?:media\/[a-f0-9-]{36}\.(?:webp|jpg|png)|(?:hero|c\d{1,2}|b\d)\.webp)$/)
const sub=short.regex(/^[^|]+$/)
const schema=z.object({id:z.string().regex(/^[\w.-]{1,80}$/),name:short,sku:opt,stock:z.number().finite(),price:z.number().positive().finite().nullable(),unit:short,cat:short,sub,brand:opt,size:opt,material:opt,featured:z.number().int().min(0).max(1),review:z.number().int().min(0).max(1),status:z.enum(['published','draft','archived']),description:z.string().max(5000),spec:z.string().max(5000),images:z.string().max(500).refine(s=>!s||s.split(',').every(v=>image.safeParse(v).success))})
const hours=z.string().regex(/^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/).refine(t=>t.slice(0,5)<t.slice(6))
const config=z.object({headline:short.max(110),hero:image,banner:short.max(100),phone:short.regex(/^(\+?62|0)[0-9 -]{8,18}$/),address:short,weekday:hours,sunday:hours,maps:z.string().max(1000).regex(/^https:\/\/(?:(?:www\.)?google\.com\/maps|maps\.app\.goo\.gl\/|maps\.google\.com\/)/),title:short,seo:short})
export async function GET(req:Request){
 if(!await owner())return no()
 try{
 const p=new URL(req.url).searchParams
 if(p.has('categories'))return json({all:(await getState()).all})
 if(p.has('log'))return json((await db().prepare('SELECT time,action,detail FROM log ORDER BY id DESC LIMIT 100').all()).results)
 const q=normalize(p.get('q')||'').slice(0,120)
 const cond=[q?'(instr(search,?)>0 OR instr(lower(replace(id,\'-\',\'\')),?)>0)':'1=1']
 const bindings=q?[q,q]:[]
 if(p.has('review'))cond.push('review=1')
 if(p.has('ask'))cond.push('price IS NULL')
 const filter=' FROM products WHERE '+cond.join(' AND ')
 const [rows,count]=await db().batch([db().prepare('SELECT *'+filter+' ORDER BY name,id LIMIT 30 OFFSET ?').bind(...bindings,Math.max(0,Math.min(1000000,Number(p.get('offset'))||0))),db().prepare('SELECT count(*) n'+filter).bind(...bindings)])
 return json({items:rows.results,count:(count.results[0] as {n:number}).n})
 }catch{return json({error:'D1 sementara tidak tersedia atau kuota habis. Coba setelah reset kuota.'},503)}
}
async function upload(form:FormData,actor:string){
 const bucket=env.BUCKET
 if(!bucket)return json({error:'Unggah foto belum aktif. Penyimpanan R2 tidak dikonfigurasi. Data produk tetap dapat disimpan tanpa foto.'},503)
 const f=form.get('image')
 if(!f||typeof f==='string'||f.size<30||f.size>3000000)throw new Invalid('Unggah JPG, PNG, atau WebP maksimal 3 MB.')
 const buf=new Uint8Array(await f.arrayBuffer()),hex=Array.from(buf.slice(0,12),x=>x.toString(16).padStart(2,'0')).join('')
 const ext=hex.startsWith('ffd8ff')?'jpg':hex.startsWith('89504e470d0a1a0a')?'png':hex.startsWith('52494646')&&hex.endsWith('57454250')?'webp':''
 if(!ext||f.type!=='image/'+(ext==='jpg'?'jpeg':ext))throw new Invalid('Format gambar tidak sesuai.')
 const key=crypto.randomUUID()+'.'+ext
 await bucket.put(key,buf,{httpMetadata:{contentType:f.type}})
 await log(actor,'Unggah foto',key).run()
 return json({path:'/media/'+key})
}
export async function POST(req:Request){
 const u=await owner()
 if(!u||req.headers.get('X-Aura')!=='admin'||req.headers.get('Sec-Fetch-Site')==='cross-site')return no()
 const origin=req.headers.get('Origin')
 if(!origin||origin!==new URL(req.url).origin)return no()
 if(Number(req.headers.get('content-length'))>11000000)return json({error:'Berkas terlalu besar.'},413)
 const actor=u.userId
 try{
 if(req.headers.get('content-type')?.includes('multipart/form-data')){
 const form=await req.formData()
 if(form.has('image'))return await upload(form,actor)
 const result=await importFiles(form,actor)
 if(result.applied){try{await publishCatalog()}catch{return json({...result,publicationWarning:'Impor berhasil disimpan, tetapi publikasi katalog gagal. Publikasikan ulang melalui admin.'})}}
 return json(result)
 }
 const {kind,data,create}=await req.json() as any
 if(kind==='publish'){try{return json({ok:true,published:await publishCatalog()})}catch{return json({error:'Publikasi gagal. Coba lagi setelah D1 tersedia.'},503)}}
 const {all}=await getState()
 if(kind==='store'){
 const v=config.parse(data)
 await db().batch([put('store',v),log(actor,'Pengaturan','Profil, tampilan dan SEO')])
 }else if(kind==='product'){
 const v=schema.parse(data)
 const old=await db().prepare('select * from products where id=?').bind(v.id).first<any>()
 if(create&&old)throw new Invalid('Product ID sudah terdaftar.')
 if(!create&&!old)throw new Invalid('Produk tidak ditemukan.')
 if(!all.some(c=>c.id===v.cat&&c.subs.includes(v.sub)))throw new Invalid('Pilih subkategori yang sesuai atau tambahkan melalui menu Kategori.')
 const row={...(old||makeRow([v.id,v.name,v.stock,v.unit,v.sku,v.price])),...v,manual:1,origin:old?.origin||'manual'}
 row.search=searchText(row)
 await db().batch([...operations([row],'edit'),log(actor,create?'Produk baru':'Edit produk',v.id+' • '+v.name+' • '+v.status+' • '+v.stock+' '+v.unit+' • '+(v.price||'Tanya Harga'))])
 }else if(kind==='category'){
 const v=z.object({id:z.string().regex(/^[a-z0-9-]+$/),name:short,image,priority:z.number().int(),visible:z.boolean(),home:z.boolean(),subs:z.array(sub).max(150),hidden:z.array(sub).max(150)}).parse(data)
 const prev=all.find(c=>c.id===v.id)
 if(!prev&&!create||prev&&create)throw new Invalid('Periksa ID kategori.')
 const renames=z.array(z.tuple([sub,sub])).parse(data.renames||[])
 const ops:D1PreparedStatement[]=[]
 if(prev){
 for(const [from,to] of renames){
 if(!prev.subs.includes(from)||prev.subs.includes(to))throw new Invalid('Nama subkategori tidak valid atau sudah digunakan.')
 prev.subs[prev.subs.indexOf(from)]=to
 ops.push(db().prepare("UPDATE products SET sub=?,manual=1,search=search||' '||? WHERE cat=? AND sub=?").bind(to,normalize(to),prev.id,from))
 }
 if(prev.subs.some(s=>!v.subs.includes(s)))throw new Invalid('Muat ulang sebelum mengubah subkategori.')
 Object.assign(prev,v)
 }else all.push({...v,count:0,counts:{}})
 if(new Set(v.subs).size!==v.subs.length||all.filter(c=>c.home&&c.visible).length>6)throw new Invalid('Subkategori harus unik. Maksimal enam kategori aktif di beranda.')
 await db().batch([...ops,put('categories',all.map(({counts,count,...c})=>c)),log(actor,'Kategori',v.name)])
 }else throw new Invalid('Aksi tidak dikenal.')
 let publicationWarning:string|undefined
 try{await publishCatalog()}catch{publicationWarning='Perubahan tersimpan di D1, tetapi publikasi gagal. Publikasikan ulang melalui admin.'}
 try{const next=await getState()
 return json({ok:true,all:next.all,cfg:next.cfg,publicationWarning})}catch{return json({ok:true,refreshRequired:true,publicationWarning:publicationWarning||"Perubahan disimpan, tetapi tampilan admin belum dapat diperbarui. Muat ulang setelah D1 tersedia."})}
 }catch(err){
 if(err instanceof Invalid)return json({error:err.message},400)
 if(err instanceof z.ZodError)return json({error:'Periksa isian '+err.issues.map(v=>v.path.join('.')).join(', ')+'.'},400)
 console.error('Admin operation',err instanceof Error?err.name:'failed')
 return json({error:'Gagal menyimpan. Periksa format dan coba lagi.'},500)
 }
}
